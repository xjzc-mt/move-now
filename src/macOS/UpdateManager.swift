import Cocoa
import CryptoKit
import Foundation

@MainActor
final class UpdateManager: NSObject, URLSessionDownloadDelegate {
    struct UpdateState {
        var currentVersion: String
        var status: String              // "idle" | "checking" | "up_to_date" | "available" | "downloading" | "ready" | "installing" | "error"
        var latestVersion: String
        var downloadProgress: Int
        var message: String
        var releaseUrl: String

        func toJSONString() -> String {
            let dict: [String: Any] = [
                "currentVersion": currentVersion,
                "status": status,
                "latestVersion": latestVersion,
                "downloadProgress": downloadProgress,
                "message": message,
                "releaseUrl": releaseUrl
            ]
            guard let data = try? JSONSerialization.data(withJSONObject: dict, options: []),
                  let str = String(data: data, encoding: .utf8) else {
                return "{}"
            }
            return str
        }
    }

    private let repoSlug = "xjzc-mt/move-now"
    private let latestManifestURL = URL(string: "https://github.com/xjzc-mt/move-now/releases/latest/download/latest.json")!
    private let latestAPIURL = URL(string: "https://api.github.com/repos/xjzc-mt/move-now/releases/latest")!
    private let defaultReleasePage = "https://github.com/xjzc-mt/move-now/releases/latest"
    private let lastCheckDefaultsKey = "MoveNow.updater.lastCheckEpoch"
    private let checkIntervalSec: TimeInterval = 12 * 3600

    private var state: UpdateState
    private var autoCheckEnabled: Bool = true
    private var autoInstallEnabled: Bool = true
    private var autoTimer: DispatchSourceTimer?
    private var availableDownloadURL: URL?
    private var availableSha256: String?
    private var downloadSession: URLSession?
    private var activeDownloadTask: URLSessionDownloadTask?
    private var applyImmediatelyWhenReady: Bool = false
    private var stagedAppURL: URL?
    private var stagedRootDir: URL?
    private var stagedVersion: String?
    private var isChecking: Bool = false

    var onStateChange: ((String) -> Void)?
    var onPrepareForRestart: (() -> Void)?

    override init() {
        let ver = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0.1.4"
        self.state = UpdateState(
            currentVersion: ver,
            status: "idle",
            latestVersion: ver,
            downloadProgress: 0,
            message: "",
            releaseUrl: defaultReleasePage
        )
        super.init()
    }

    func currentStateJSON() -> String {
        return state.toJSONString()
    }

    var hasUpdateAvailable: Bool {
        return state.status == "available" || state.status == "downloading" || state.status == "ready" || state.status == "installing"
    }

    var isReadyForIdleAutoInstall: Bool {
        return autoCheckEnabled && autoInstallEnabled && state.status == "ready"
    }

    var availableVersion: String {
        return state.latestVersion
    }

    func startAutoCheckIfEnabled(_ enabled: Bool, autoInstall: Bool = true) {
        autoCheckEnabled = enabled
        autoInstallEnabled = autoInstall
        scheduleTimerIfNeeded()
        guard enabled else { return }
        let last = UserDefaults.standard.double(forKey: lastCheckDefaultsKey)
        let now = Date().timeIntervalSince1970
        let delay: TimeInterval = (now - last) >= checkIntervalSec ? 10.0 : max(60.0, checkIntervalSec - (now - last))
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            guard let self, self.autoCheckEnabled else { return }
            let cur = Date().timeIntervalSince1970
            let lastCheck = UserDefaults.standard.double(forKey: self.lastCheckDefaultsKey)
            if cur - lastCheck >= self.checkIntervalSec - 5 {
                self.checkForUpdates(manual: false)
            }
        }
    }

    func setAutoCheckEnabled(_ enabled: Bool) {
        let wasEnabled = autoCheckEnabled
        autoCheckEnabled = enabled
        scheduleTimerIfNeeded()
        if enabled && !wasEnabled {
            if state.status == "available" && autoInstallEnabled && canSilentAutoStage() {
                beginDownload(applyImmediately: false)
                return
            }
            let last = UserDefaults.standard.double(forKey: lastCheckDefaultsKey)
            if Date().timeIntervalSince1970 - last >= checkIntervalSec {
                checkForUpdates(manual: false)
            }
        }
    }

    func setAutoInstallEnabled(_ enabled: Bool) {
        let wasEnabled = autoInstallEnabled
        autoInstallEnabled = enabled
        if enabled && !wasEnabled && autoCheckEnabled && state.status == "available" && canSilentAutoStage() {
            beginDownload(applyImmediately: false)
        }
    }

    private func scheduleTimerIfNeeded() {
        autoTimer?.cancel()
        autoTimer = nil
        guard autoCheckEnabled else { return }
        let timer = DispatchSource.makeTimerSource(queue: .main)
        timer.schedule(deadline: .now() + checkIntervalSec, repeating: checkIntervalSec, leeway: .seconds(300))
        timer.setEventHandler { [weak self] in
            Task { @MainActor in
                guard let self, self.autoCheckEnabled else { return }
                self.checkForUpdates(manual: false)
            }
        }
        timer.resume()
        autoTimer = timer
    }

    func checkForUpdates(manual: Bool) {
        if isChecking || state.status == "downloading" || state.status == "installing" {
            return
        }
        isChecking = true
        if manual {
            updateState(status: "checking", message: "正在检查更新…")
        }

        Task {
            defer {
                Task { @MainActor in
                    self.isChecking = false
                }
            }
            do {
                let info = try await fetchLatestReleaseInfo()
                UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: lastCheckDefaultsKey)
                await MainActor.run {
                    self.applyFetchedRelease(info, manual: manual)
                }
            } catch {
                await MainActor.run {
                    if manual {
                        self.updateState(
                            status: "error",
                            message: "检查更新失败，请确认网络或前往 GitHub 下载"
                        )
                    } else if self.state.status == "checking" {
                        self.updateState(status: "idle", message: "")
                    }
                }
            }
        }
    }

    func installAvailableUpdate() {
        if state.status == "ready" {
            applyStagedUpdateNow()
            return
        }
        if state.status == "downloading" {
            applyImmediatelyWhenReady = true
            return
        }
        guard (state.status == "available" || state.status == "error"), availableDownloadURL != nil else {
            return
        }
        beginDownload(applyImmediately: true)
    }

    private func canSilentAutoStage() -> Bool {
        let bundleURL = Bundle.main.bundleURL
        return !bundleURL.path.hasPrefix("/Volumes/") && isTargetWritable(bundleURL)
    }

    private func beginDownload(applyImmediately: Bool) {
        guard let url = availableDownloadURL else { return }
        if state.status == "downloading" || state.status == "installing" {
            if applyImmediately {
                applyImmediatelyWhenReady = true
            }
            return
        }

        // Guard against running directly from a read-only DMG mount (/Volumes/...)
        let bundleURL = Bundle.main.bundleURL
        let bundlePath = bundleURL.path
        if bundlePath.hasPrefix("/Volumes/") || !isTargetWritable(bundleURL) {
            if applyImmediately {
                updateState(
                    status: "error",
                    message: "当前处于只读磁盘映像中，请先拖入应用程序目录或前往手动下载"
                )
            }
            return
        }

        applyImmediatelyWhenReady = applyImmediately
        updateState(status: "downloading", downloadProgress: 0, message: "正在下载 v\(state.latestVersion)…")
        let cfg = URLSessionConfiguration.ephemeral
        cfg.timeoutIntervalForRequest = 20
        cfg.timeoutIntervalForResource = 300
        let session = URLSession(configuration: cfg, delegate: self, delegateQueue: nil)
        self.downloadSession = session
        var req = URLRequest(url: url)
        req.setValue("MoveNow-macOS/\(state.currentVersion)", forHTTPHeaderField: "User-Agent")
        let task = session.downloadTask(with: req)
        self.activeDownloadTask = task
        task.resume()
    }

    private func isTargetWritable(_ appURL: URL) -> Bool {
        let fm = FileManager.default
        let parent = appURL.deletingLastPathComponent()
        return fm.isWritableFile(atPath: parent.path) && (!fm.fileExists(atPath: appURL.path) || fm.isWritableFile(atPath: appURL.path))
    }

    // MARK: - URLSessionDownloadDelegate

    nonisolated func urlSession(
        _ session: URLSession,
        downloadTask: URLSessionDownloadTask,
        didWriteData bytesWritten: Int64,
        totalBytesWritten: Int64,
        totalBytesExpectedToWrite: Int64
    ) {
        let pct: Int
        if totalBytesExpectedToWrite > 0 {
            pct = max(0, min(99, Int((Double(totalBytesWritten) / Double(totalBytesExpectedToWrite)) * 100.0)))
        } else {
            pct = 15
        }
        Task { @MainActor [weak self] in
            guard let self, self.state.status == "downloading" else { return }
            if pct != self.state.downloadProgress {
                self.updateState(
                    status: "downloading",
                    downloadProgress: pct,
                    message: "正在下载 v\(self.state.latestVersion) (\(pct)%)…"
                )
            }
        }
    }

    nonisolated func urlSession(
        _ session: URLSession,
        downloadTask: URLSessionDownloadTask,
        didFinishDownloadingTo location: URL
    ) {
        let fm = FileManager.default
        let cacheBase = fm.urls(for: .cachesDirectory, in: .userDomainMask).first
            ?? fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/Caches")
        let stagingDir = cacheBase.appendingPathComponent("com.movenow.app/update-staging", isDirectory: true)
        try? fm.removeItem(at: stagingDir)
        do {
            try fm.createDirectory(at: stagingDir, withIntermediateDirectories: true)
            let zipURL = stagingDir.appendingPathComponent("update.zip")
            try fm.moveItem(at: location, to: zipURL)
            Task { @MainActor [weak self] in
                self?.finalizeDownloadedArchive(zipURL: zipURL, stagingDir: stagingDir)
            }
        } catch {
            Task { @MainActor [weak self] in
                self?.failDownload("保存安装包失败：\(error.localizedDescription)")
            }
        }
    }

    nonisolated func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        didCompleteWithError error: Error?
    ) {
        guard let error else { return }
        Task { @MainActor [weak self] in
            self?.failDownload("下载中断：\(error.localizedDescription)")
        }
    }

    private func failDownload(_ msg: String, forceErrorState: Bool = false) {
        let shouldShowError = applyImmediatelyWhenReady || forceErrorState
        applyImmediatelyWhenReady = false
        activeDownloadTask = nil
        downloadSession?.invalidateAndCancel()
        downloadSession = nil
        clearStagedMetadata()
        if shouldShowError {
            updateState(status: "error", downloadProgress: 0, message: msg)
        } else if availableDownloadURL != nil {
            updateState(status: "available", downloadProgress: 0, message: "发现新版本 v\(state.latestVersion)")
        } else {
            updateState(status: "idle", downloadProgress: 0, message: "")
        }
    }

    private func clearStagedMetadata() {
        stagedAppURL = nil
        stagedRootDir = nil
        stagedVersion = nil
    }

    private func hasValidStagedBundle(forVersion ver: String) -> Bool {
        guard stagedVersion == ver,
              let appURL = stagedAppURL,
              let rootDir = stagedRootDir,
              FileManager.default.fileExists(atPath: rootDir.path) else {
            return false
        }
        let execPath = appURL.appendingPathComponent("Contents/MacOS/MoveNow").path
        return FileManager.default.isExecutableFile(atPath: execPath)
    }

    private func finalizeDownloadedArchive(zipURL: URL, stagingDir: URL) {
        let shouldInstallNow = applyImmediatelyWhenReady
        applyImmediatelyWhenReady = false
        activeDownloadTask = nil
        downloadSession?.finishTasksAndInvalidate()
        downloadSession = nil

        let expectedHash = availableSha256?.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if let expected = expectedHash, !expected.isEmpty {
            do {
                let data = try Data(contentsOf: zipURL, options: .mappedIfSafe)
                let digest = SHA256.hash(data: data)
                let actual = digest.map { String(format: "%02x", $0) }.joined()
                guard actual == expected else {
                    try? FileManager.default.removeItem(at: stagingDir)
                    clearStagedMetadata()
                    updateState(status: "error", downloadProgress: 0, message: "安装包 SHA-256 校验未通过，已中止更新")
                    return
                }
            } catch {
                try? FileManager.default.removeItem(at: stagingDir)
                failDownload("校验安装包失败", forceErrorState: shouldInstallNow)
                return
            }
        }

        let extractDir = stagingDir.appendingPathComponent("extracted", isDirectory: true)
        try? FileManager.default.createDirectory(at: extractDir, withIntermediateDirectories: true)

        let unzip = Process()
        unzip.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
        unzip.arguments = ["-x", "-k", zipURL.path, extractDir.path]
        do {
            try unzip.run()
            unzip.waitUntilExit()
            guard unzip.terminationStatus == 0 else {
                try? FileManager.default.removeItem(at: stagingDir)
                failDownload("解压更新包失败", forceErrorState: shouldInstallNow)
                return
            }
        } catch {
            try? FileManager.default.removeItem(at: stagingDir)
            failDownload("无法启动解压工具", forceErrorState: shouldInstallNow)
            return
        }

        try? FileManager.default.removeItem(at: zipURL)

        guard let stagedApp = locateAppBundle(in: extractDir) else {
            try? FileManager.default.removeItem(at: stagingDir)
            failDownload("更新包中未找到 MoveNow.app", forceErrorState: shouldInstallNow)
            return
        }

        let execPath = stagedApp.appendingPathComponent("Contents/MacOS/MoveNow").path
        guard FileManager.default.isExecutableFile(atPath: execPath) else {
            try? FileManager.default.removeItem(at: stagingDir)
            failDownload("更新包结构不完整", forceErrorState: shouldInstallNow)
            return
        }

        let xattrProc = Process()
        xattrProc.executableURL = URL(fileURLWithPath: "/usr/bin/xattr")
        xattrProc.arguments = ["-cr", stagedApp.path]
        try? xattrProc.run()
        xattrProc.waitUntilExit()

        self.stagedAppURL = stagedApp
        self.stagedRootDir = stagingDir
        self.stagedVersion = state.latestVersion

        if shouldInstallNow {
            applyStagedUpdateNow()
        } else {
            updateState(
                status: "ready",
                downloadProgress: 100,
                message: "新版本 v\(state.latestVersion) 已就绪，将在静置时自动完成更新"
            )
        }
    }

    func applyStagedUpdateNow() {
        guard state.status != "installing" else { return }
        guard let stagedApp = stagedAppURL,
              let stagingDir = stagedRootDir,
              FileManager.default.isExecutableFile(atPath: stagedApp.appendingPathComponent("Contents/MacOS/MoveNow").path) else {
            clearStagedMetadata()
            if availableDownloadURL != nil {
                updateState(status: "available", downloadProgress: 0, message: "发现新版本 v\(state.latestVersion)")
                beginDownload(applyImmediately: true)
            }
            return
        }

        updateState(status: "installing", downloadProgress: 100, message: "正在替换并重启应用…")
        onPrepareForRestart?()

        let targetApp = Bundle.main.bundleURL.path
        let pid = ProcessInfo.processInfo.processIdentifier
        let scriptPath = NSTemporaryDirectory() + "movenow-update-\(pid).sh"
        let escapedTarget = shellQuote(targetApp)
        let escapedStaged = shellQuote(stagedApp.path)
        let escapedStaging = shellQuote(stagingDir.path)
        let escapedScript = shellQuote(scriptPath)

        let scriptBody = """
        #!/bin/sh
        PID=\(pid)
        i=0
        while kill -0 "$PID" 2>/dev/null && [ $i -lt 50 ]; do
          sleep 0.2
          i=$((i + 1))
        done
        rm -rf \(escapedTarget)
        if mv \(escapedStaged) \(escapedTarget); then
          xattr -cr \(escapedTarget) 2>/dev/null || true
          open \(escapedTarget)
        fi
        rm -rf \(escapedStaging)
        rm -f \(escapedScript)
        """

        do {
            try scriptBody.write(toFile: scriptPath, atomically: true, encoding: .utf8)
            try FileManager.default.setAttributes([.posixPermissions: 0o755], ofItemAtPath: scriptPath)
            let runner = Process()
            runner.executableURL = URL(fileURLWithPath: "/bin/sh")
            runner.arguments = ["-c", "/usr/bin/nohup /bin/sh \(escapedScript) >/dev/null 2>&1 &"]
            try runner.run()
            runner.waitUntilExit()

            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                NSApp.terminate(nil)
            }
        } catch {
            updateState(status: "error", downloadProgress: 0, message: "启动安装脚本失败，请尝试手动下载")
        }
    }

    private func locateAppBundle(in root: URL) -> URL? {
        let direct = root.appendingPathComponent("MoveNow.app")
        if FileManager.default.fileExists(atPath: direct.path) {
            return direct
        }
        guard let items = try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil) else {
            return nil
        }
        return items.first { $0.pathExtension == "app" }
    }

    private func shellQuote(_ s: String) -> String {
        return "'" + s.replacingOccurrences(of: "'", with: "'\"'\"'") + "'"
    }

    // MARK: - Manifest & GitHub API Fetching

    private struct ReleaseInfo {
        let version: String
        let macDownloadURL: URL
        let macSha256: String?
        let releasePageURL: String
    }

    private func fetchLatestReleaseInfo() async throws -> ReleaseInfo {
        if let info = try? await fetchFromManifest() {
            return info
        }
        return try await fetchFromGitHubAPI()
    }

    private func fetchFromManifest() async throws -> ReleaseInfo {
        var req = URLRequest(url: latestManifestURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 12)
        req.setValue("MoveNow-macOS/\(state.currentVersion)", forHTTPHeaderField: "User-Agent")
        let (data, resp) = try await URLSession.shared.data(for: req)
        guard let http = resp as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let rawVer = json["version"] as? String else {
            throw URLError(.cannotParseResponse)
        }
        let ver = normalizeVersion(rawVer)
        let releasePage = (json["releaseUrl"] as? String) ?? defaultReleasePage
        let platforms = json["platforms"] as? [String: Any]
        let mac = (platforms?["macos-universal"] as? [String: Any])
            ?? (platforms?["macos"] as? [String: Any])
            ?? (platforms?["mac"] as? [String: Any])
        guard let urlStr = mac?["url"] as? String, let url = URL(string: urlStr) else {
            throw URLError(.cannotParseResponse)
        }
        let sha = mac?["sha256"] as? String
        return ReleaseInfo(version: ver, macDownloadURL: url, macSha256: sha, releasePageURL: releasePage)
    }

    private func fetchFromGitHubAPI() async throws -> ReleaseInfo {
        var req = URLRequest(url: latestAPIURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 12)
        req.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        req.setValue("MoveNow-macOS/\(state.currentVersion)", forHTTPHeaderField: "User-Agent")
        let (data, resp) = try await URLSession.shared.data(for: req)
        guard let http = resp as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let tag = json["tag_name"] as? String,
              let assets = json["assets"] as? [[String: Any]] else {
            throw URLError(.cannotParseResponse)
        }
        let ver = normalizeVersion(tag)
        let htmlUrl = (json["html_url"] as? String) ?? defaultReleasePage
        guard let macAsset = assets.first(where: {
            let name = ($0["name"] as? String ?? "").lowercased()
            return name.contains("macos") && name.hasSuffix(".zip")
        }), let urlStr = macAsset["browser_download_url"] as? String, let dlURL = URL(string: urlStr) else {
            throw URLError(.fileDoesNotExist)
        }
        return ReleaseInfo(version: ver, macDownloadURL: dlURL, macSha256: nil, releasePageURL: htmlUrl)
    }

    private func applyFetchedRelease(_ info: ReleaseInfo, manual: Bool) {
        if Self.compareVersions(info.version, state.currentVersion) > 0 {
            availableDownloadURL = info.macDownloadURL
            availableSha256 = info.macSha256
            if state.status == "ready" && hasValidStagedBundle(forVersion: info.version) {
                updateState(
                    status: "ready",
                    latestVersion: info.version,
                    downloadProgress: 100,
                    message: "新版本 v\(info.version) 已就绪，将在静置时自动完成更新",
                    releaseUrl: info.releasePageURL
                )
                return
            }
            clearStagedMetadata()
            updateState(
                status: "available",
                latestVersion: info.version,
                downloadProgress: 0,
                message: "发现新版本 v\(info.version)",
                releaseUrl: info.releasePageURL
            )
            if autoCheckEnabled && autoInstallEnabled && canSilentAutoStage() {
                beginDownload(applyImmediately: false)
            }
        } else {
            availableDownloadURL = nil
            availableSha256 = nil
            clearStagedMetadata()
            if manual {
                updateState(
                    status: "up_to_date",
                    latestVersion: info.version,
                    downloadProgress: 0,
                    message: "当前 v\(state.currentVersion) 已是最新版本",
                    releaseUrl: info.releasePageURL
                )
            } else if state.status == "checking" {
                updateState(status: "idle", message: "")
            }
        }
    }

    private func updateState(
        status: String,
        latestVersion: String? = nil,
        downloadProgress: Int? = nil,
        message: String? = nil,
        releaseUrl: String? = nil
    ) {
        state.status = status
        if let v = latestVersion { state.latestVersion = v }
        if let p = downloadProgress { state.downloadProgress = p }
        if let m = message { state.message = m }
        if let u = releaseUrl { state.releaseUrl = u }
        onStateChange?(state.toJSONString())
    }

    private func normalizeVersion(_ raw: String) -> String {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.hasPrefix("v") || s.hasPrefix("V") {
            s.removeFirst()
        }
        if let dash = s.firstIndex(of: "-") {
            s = String(s[..<dash])
        }
        return s.isEmpty ? "0.0.0" : s
    }

    static func compareVersions(_ a: String, _ b: String) -> Int {
        func parts(_ s: String) -> [Int] {
            let clean = s.trimmingCharacters(in: .whitespacesAndNewlines)
                .trimmingCharacters(in: CharacterSet(charactersIn: "vV"))
                .split(separator: "-", maxSplits: 1).first.map(String.init) ?? ""
            let nums = clean.split(separator: ".").map { Int($0) ?? 0 }
            return [
                nums.count > 0 ? nums[0] : 0,
                nums.count > 1 ? nums[1] : 0,
                nums.count > 2 ? nums[2] : 0
            ]
        }
        let pa = parts(a)
        let pb = parts(b)
        for i in 0..<3 {
            if pa[i] > pb[i] { return 1 }
            if pa[i] < pb[i] { return -1 }
        }
        return 0
    }
}
