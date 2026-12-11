import Cocoa
import WebKit

@MainActor
protocol WebBridgeDelegate: AnyObject {
    func handleWebMessage(type: String, payload: [String: Any], sourceView: WKWebView)
}

private final class WeakScriptHandler: NSObject, WKScriptMessageHandler {
    weak var owner: WebViewHost?

    init(owner: WebViewHost) {
        self.owner = owner
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let type = body["type"] as? String else {
            return
        }
        let payload = body["payload"] as? [String: Any] ?? [:]
        Task { @MainActor [weak self] in
            self?.owner?.didReceiveMessage(type: type, payload: payload)
        }
    }
}

private final class HostWebView: WKWebView {
    var dragTopBarHeight: CGFloat = 0

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool {
        return true
    }

    override func mouseDown(with event: NSEvent) {
        if dragTopBarHeight > 0, let win = self.window {
            let pt = convert(event.locationInWindow, from: nil)
            let checkY = isFlipped ? pt.y : (bounds.height - pt.y)
            if checkY >= 0 && checkY <= dragTopBarHeight {
                win.performDrag(with: event)
                return
            }
        }
        super.mouseDown(with: event)
    }
}

@MainActor
final class WebViewHost: NSObject, WKNavigationDelegate {
    let webView: WKWebView
    weak var delegate: WebBridgeDelegate?
    private let pageName: String
    private let queryItems: [URLQueryItem]
    private var isReady: Bool = false
    private var pendingViewportJSON: String?
    private var pendingSnapshotJSON: String?
    private var pendingInsightsJSON: String?
    private var pendingPostcardJSON: String?
    private var pendingUpdateJSON: String?

    init(pageName: String, queryItems: [URLQueryItem] = [], delegate: WebBridgeDelegate? = nil) {
        self.pageName = pageName
        self.queryItems = queryItems
        self.delegate = delegate

        let config = WKWebViewConfiguration()
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")
        let ucc = WKUserContentController()
        config.userContentController = ucc

        let wv = HostWebView(frame: .zero, configuration: config)
        if pageName == "preferences" || pageName == "welcome" || pageName == "insights" {
            wv.dragTopBarHeight = 46
        }
        wv.setValue(false, forKey: "drawsBackground")
        wv.allowsBackForwardNavigationGestures = false
        self.webView = wv

        super.init()

        let handler = WeakScriptHandler(owner: self)
        ucc.add(handler, name: "moveNow")
        wv.navigationDelegate = self

        loadPage(pageName: pageName, queryItems: queryItems)
    }

    private func loadPage(pageName: String, queryItems: [URLQueryItem]) {
        guard let resourceURL = Bundle.main.resourceURL else {
            NSLog("[MoveNow] Missing bundle resourceURL")
            return
        }
        let uiRoot = resourceURL.appendingPathComponent("ui", isDirectory: true).standardizedFileURL
        let pageURL = uiRoot.appendingPathComponent("views/\(pageName).html").standardizedFileURL
        var comps = URLComponents(url: pageURL, resolvingAgainstBaseURL: true)
        if !queryItems.isEmpty {
            comps?.queryItems = queryItems
        }
        // IMPORTANT: Do NOT call `.standardizedFileURL` on `comps?.url` — Foundation strips `?queryItems` on file URLs!
        let finalURL = comps?.url ?? pageURL
        webView.loadFileURL(finalURL, allowingReadAccessTo: uiRoot)
    }

    func pushViewportConfigJSON(_ json: String) {
        pendingViewportJSON = json
        guard isReady else { return }
        evaluateViewportConfig(json)
    }

    func pushSnapshotJSON(_ json: String) {
        pendingSnapshotJSON = json
        guard isReady else { return }
        evaluateSnapshot(json)
    }

    func pushInsightsJSON(_ json: String) {
        pendingInsightsJSON = json
        guard isReady else { return }
        evaluateInsights(json)
    }

    func resetInsightsView() {
        guard isReady else { return }
        webView.evaluateJavaScript("window.__moveNowResetInsightsView && window.__moveNowResetInsightsView();", completionHandler: nil)
    }

    func resetPreferencesView() {
        guard isReady else { return }
        webView.evaluateJavaScript("window.__moveNowResetPreferencesView && window.__moveNowResetPreferencesView();", completionHandler: nil)
    }

    func syncPopoverBeforeShow(snapshotJSON: String, updateJSON: String, completion: @escaping @MainActor (Double?) -> Void) {
        pendingSnapshotJSON = snapshotJSON
        pendingUpdateJSON = updateJSON
        guard isReady else {
            completion(nil)
            return
        }
        var fired = false
        let fireOnce: @MainActor (Double?) -> Void = { height in
            guard !fired else { return }
            fired = true
            completion(height)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.14) {
            Task { @MainActor in
                fireOnce(nil)
            }
        }
        let script = """
        (function(){
            if (window.__moveNowSyncPopover) {
                return window.__moveNowSyncPopover(\(snapshotJSON), \(updateJSON));
            }
            if (window.__moveNowReceiveState) window.__moveNowReceiveState(\(snapshotJSON));
            if (window.__moveNowReceiveUpdateState) window.__moveNowReceiveUpdateState(\(updateJSON));
            return null;
        })();
        """
        webView.evaluateJavaScript(script) { result, _ in
            let height = (result as? NSNumber)?.doubleValue
            Task { @MainActor in
                fireOnce(height)
            }
        }
    }

    func resetAndPushPreferencesJSON(snapshotJSON: String, updateJSON: String, onPainted: (() -> Void)? = nil) {
        pendingSnapshotJSON = snapshotJSON
        pendingUpdateJSON = updateJSON
        guard isReady else {
            onPainted?()
            return
        }
        guard let onPainted else {
            let script = """
            if (window.__moveNowResetPreferencesView) {
                window.__moveNowResetPreferencesView(\(snapshotJSON), \(updateJSON));
            } else {
                if (window.__moveNowReceiveState) window.__moveNowReceiveState(\(snapshotJSON));
                if (window.__moveNowReceiveUpdateState) window.__moveNowReceiveUpdateState(\(updateJSON));
            }
            """
            webView.evaluateJavaScript(script, completionHandler: nil)
            return
        }
        var fired = false
        let fireOnce: @MainActor () -> Void = {
            guard !fired else { return }
            fired = true
            onPainted()
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.14) {
            Task { @MainActor in
                fireOnce()
            }
        }
        let body = """
        if (window.__moveNowResetPreferencesView) {
            window.__moveNowResetPreferencesView(\(snapshotJSON), \(updateJSON));
        } else {
            if (window.__moveNowReceiveState) window.__moveNowReceiveState(\(snapshotJSON));
            if (window.__moveNowReceiveUpdateState) window.__moveNowReceiveUpdateState(\(updateJSON));
        }
        return await new Promise(function(resolve) {
            requestAnimationFrame(function() {
                requestAnimationFrame(function() { resolve(true); });
            });
        });
        """
        webView.callAsyncJavaScript(body, arguments: [:], in: nil, in: .page) { _ in
            Task { @MainActor in
                fireOnce()
            }
        }
    }

    func resetAndPushInsightsJSON(_ json: String, onPainted: (() -> Void)? = nil) {
        pendingInsightsJSON = json
        guard isReady else {
            onPainted?()
            return
        }
        guard let onPainted else {
            let script = "window.__moveNowResetInsightsView ? window.__moveNowResetInsightsView(\(json)) : (window.__moveNowReceiveInsights && window.__moveNowReceiveInsights(\(json)));"
            webView.evaluateJavaScript(script, completionHandler: nil)
            return
        }
        var fired = false
        let fireOnce: @MainActor () -> Void = {
            guard !fired else { return }
            fired = true
            onPainted()
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.14) {
            Task { @MainActor in
                fireOnce()
            }
        }
        let body = """
        if (window.__moveNowResetInsightsView) {
            window.__moveNowResetInsightsView(\(json));
        } else if (window.__moveNowReceiveInsights) {
            window.__moveNowReceiveInsights(\(json));
        }
        return await new Promise(function(resolve) {
            requestAnimationFrame(function() {
                requestAnimationFrame(function() { resolve(true); });
            });
        });
        """
        webView.callAsyncJavaScript(body, arguments: [:], in: nil, in: .page) { _ in
            Task { @MainActor in
                fireOnce()
            }
        }
    }

    func pushPostcardJSON(_ json: String) {
        pendingPostcardJSON = json
        guard isReady else { return }
        evaluatePostcard(json)
    }

    func pushUpdateStateJSON(_ json: String) {
        pendingUpdateJSON = json
        guard isReady else { return }
        evaluateUpdateState(json)
    }

    func prepareFadeOut() {
        guard isReady else { return }
        webView.evaluateJavaScript("window.__moveNowPrepareFadeOut && window.__moveNowPrepareFadeOut();", completionHandler: nil)
    }

    func startThaw() {
        guard isReady else { return }
        webView.evaluateJavaScript("window.__moveNowStartThaw && window.__moveNowStartThaw();", completionHandler: nil)
    }

    func syncWorldEpoch(seed: UInt32, originMs: Int64) {
        guard isReady else { return }
        webView.evaluateJavaScript("window.__moveNowSyncWorldEpoch && window.__moveNowSyncWorldEpoch(\(seed), \(originMs));", completionHandler: nil)
    }

    private func evaluateViewportConfig(_ json: String) {
        let script = "window.__moveNowConfigureViewport && window.__moveNowConfigureViewport(\(json));"
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    private func evaluateSnapshot(_ json: String) {
        let script = "window.__moveNowReceiveState && window.__moveNowReceiveState(\(json));"
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    private func evaluateInsights(_ json: String) {
        let script = "window.__moveNowReceiveInsights && window.__moveNowReceiveInsights(\(json));"
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    private func evaluatePostcard(_ json: String) {
        let script = "window.__moveNowReceivePostcard && window.__moveNowReceivePostcard(\(json));"
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    private func evaluateUpdateState(_ json: String) {
        let script = "window.__moveNowReceiveUpdateState && window.__moveNowReceiveUpdateState(\(json));"
        webView.evaluateJavaScript(script, completionHandler: nil)
    }

    func didReceiveMessage(type: String, payload: [String: Any]) {
        if type == "ready" {
            isReady = true
            if let vp = pendingViewportJSON {
                evaluateViewportConfig(vp)
            }
            if let pending = pendingSnapshotJSON {
                evaluateSnapshot(pending)
            }
            if let ins = pendingInsightsJSON {
                evaluateInsights(ins)
            }
            if let card = pendingPostcardJSON {
                evaluatePostcard(card)
            }
            if let upd = pendingUpdateJSON {
                evaluateUpdateState(upd)
            }
        }
        delegate?.handleWebMessage(type: type, payload: payload, sourceView: webView)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        isReady = true
        if let vp = pendingViewportJSON {
            evaluateViewportConfig(vp)
        }
        if let pending = pendingSnapshotJSON {
            evaluateSnapshot(pending)
        }
        if let ins = pendingInsightsJSON {
            evaluateInsights(ins)
        }
        if let card = pendingPostcardJSON {
            evaluatePostcard(card)
        }
        if let upd = pendingUpdateJSON {
            evaluateUpdateState(upd)
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        NSLog("[MoveNow] WKWebView WebContent terminated (\(pageName)); reloading")
        isReady = false
        loadPage(pageName: pageName, queryItems: queryItems)
    }

    static func makeFrostedContainer(
        cornerRadius: CGFloat,
        material: NSVisualEffectView.Material = .hudWindow
    ) -> NSVisualEffectView {
        let vfx = NSVisualEffectView()
        vfx.material = material
        vfx.blendingMode = .behindWindow
        vfx.state = .active
        if cornerRadius > 0 {
            vfx.wantsLayer = true
            vfx.layer?.cornerRadius = cornerRadius
            vfx.layer?.masksToBounds = true
            vfx.maskImage = roundedMaskImage(cornerRadius: cornerRadius)
        }
        return vfx
    }

    private static func roundedMaskImage(cornerRadius r: CGFloat) -> NSImage {
        let edge = r * 2 + 4
        let image = NSImage(size: NSSize(width: edge, height: edge), flipped: false) { rect in
            NSColor.black.setFill()
            NSBezierPath(roundedRect: rect, xRadius: r, yRadius: r).fill()
            return true
        }
        image.capInsets = NSEdgeInsets(top: r, left: r, bottom: r, right: r)
        image.resizingMode = .stretch
        return image
    }
}
