// WebView.swift — 見積即答CAD（公開しているアプリのページ）を、iPhone アプリの中に表示する
//
// ・中身はいつも公開している最新版（直して公開すれば、このアプリも自動で新しくなる。審査の出し直しはいらない）
// ・電波の無い現場でも開けるよう、アプリのページの「スマホにしまう」仕組み（sw.js）が動くようにしてある（Info.plist の WKAppBoundDomains）
// ・ボッシュの距離計：ページの［📏 距離計で入れる］→ window.webkit.messageHandlers.glm に {cmd:"connect"} が来る → GLM.swift でつなぐ
//   測ったら window.LZ932.fromDevice(mm) をページへ返す。状態は window.LZ932.status(state, msg)
// ・LINE・地図・電話など、よその所はアプリの外（Safari・LINE など）で開く
// ・PDF などのダウンロードは、iPhone の共有の画面（保存・LINE で送る など）に出す

import SwiftUI
import WebKit
import UIKit

enum AppConfig {
    static let home = URL(string: "https://itutuboshijuuken-lgtm.github.io/mitsumori-cad/")!
    /// アプリの中で開いてよい所（ほかは外で開く）。Info.plist の WKAppBoundDomains と同じにする
    static let inside: [String] = [
        "itutuboshijuuken-lgtm.github.io",
        "raw.githubusercontent.com",
        "cdnjs.cloudflare.com",
        "firebasedatabase.app",
        "firebaseio.com",
        "gsi.go.jp",
    ]
    static func isInside(_ host: String?) -> Bool {
        guard let h = host?.lowercased() else { return false }
        return inside.contains { h == $0 || h.hasSuffix("." + $0) }
    }
}

struct WebScreen: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()                  // 図面・見積のデータはこのアプリの中にずっと残る
        cfg.limitsNavigationsToAppBoundDomains = true      // 「スマホにしまう」（sw.js）を動かすため
        cfg.allowsInlineMediaPlayback = true
        cfg.applicationNameForUserAgent = "MitsumoriCAD-iOS/1.0"
        let ucc = cfg.userContentController
        ucc.add(context.coordinator, name: "glm")
        // ページに「iPhone アプリの中で動いている」ことを知らせる（ページの最初に入れる）
        let js = "window.GLMNATIVE = { v: 1, connect: function(){ window.webkit.messageHandlers.glm.postMessage({cmd:'connect'}); }, disconnect: function(){ window.webkit.messageHandlers.glm.postMessage({cmd:'disconnect'}); } };"
        ucc.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let wv = WKWebView(frame: .zero, configuration: cfg)
        wv.navigationDelegate = context.coordinator
        wv.uiDelegate = context.coordinator
        wv.allowsBackForwardNavigationGestures = false
        wv.scrollView.contentInsetAdjustmentBehavior = .never   // ページ側の env(safe-area-inset-*) をそのまま効かせる
        wv.isOpaque = false
        wv.backgroundColor = .white
        #if DEBUG
        if #available(iOS 16.4, *) { wv.isInspectable = true }   // Mac の Safari から中を見られる（試す時だけ）
        #endif
        context.coordinator.web = wv
        wv.load(URLRequest(url: AppConfig.home))
        return wv
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
        weak var web: WKWebView?
        private let glm = GLM()
        private var downloadURL: URL?

        override init() {
            super.init()
            glm.onMeasure = { [weak self] mm in
                self?.call("window.LZ932 && window.LZ932.fromDevice && window.LZ932.fromDevice(\(Int(mm)))")
            }
            glm.onStatus = { [weak self] state, msg in
                self?.call("window.LZ932 && window.LZ932.status && window.LZ932.status(\(Coordinator.jsString(state)), \(Coordinator.jsString(msg)))")
            }
        }

        static func jsString(_ s: String) -> String {
            if let d = try? JSONSerialization.data(withJSONObject: [s]), let t = String(data: d, encoding: .utf8) {
                return String(t.dropFirst().dropLast())   // ["…"] → "…"
            }
            return "\"\""
        }

        private func call(_ js: String) {
            DispatchQueue.main.async { self.web?.evaluateJavaScript(js, completionHandler: nil) }
        }

        // ページからの頼み（距離計）
        func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "glm", let body = message.body as? [String: Any], let cmd = body["cmd"] as? String else { return }
            if cmd == "connect" { glm.start() }
            else if cmd == "disconnect" { glm.stop() }
        }

        // よその所はアプリの外で開く
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = action.request.url else { decisionHandler(.cancel); return }
            let scheme = (url.scheme ?? "").lowercased()
            if action.shouldPerformDownload { decisionHandler(.download); return }
            if ["about", "blob", "data"].contains(scheme) { decisionHandler(.allow); return }
            if (scheme == "https" || scheme == "http") && AppConfig.isInside(url.host) { decisionHandler(.allow); return }
            UIApplication.shared.open(url)   // LINE・地図・電話・メール・ほかのサイト
            decisionHandler(.cancel)
        }

        func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
            decisionHandler(response.canShowMIMEType ? .allow : .download)
        }

        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
        func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

        // window.open（新しい窓）
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url {
                if AppConfig.isInside(url.host) { webView.load(action.request) } else { UIApplication.shared.open(url) }
            }
            return nil
        }

        // 中身が落ちた時（メモリ不足など）は読み直す
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

        // alert / confirm / prompt（アプリの中では自分で出さないと出ない）
        func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
            let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
            present(a, orElse: completionHandler)
        }

        func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "キャンセル", style: .cancel) { _ in completionHandler(false) })
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
            present(a, orElse: { completionHandler(false) })
        }

        func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
            let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
            a.addTextField { $0.text = defaultText }
            a.addAction(UIAlertAction(title: "キャンセル", style: .cancel) { _ in completionHandler(nil) })
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
            present(a, orElse: { completionHandler(nil) })
        }

        private func topVC() -> UIViewController? {
            let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            var vc = scenes.flatMap { $0.windows }.first { $0.isKeyWindow }?.rootViewController
            while let p = vc?.presentedViewController { vc = p }
            return vc
        }

        private func present(_ vc: UIViewController, orElse fallback: @escaping () -> Void) {
            guard let top = topVC() else { fallback(); return }
            top.present(vc, animated: true)
        }

        // ダウンロード（PDF など）→ 共有の画面
        func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
            let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            let url = dir.appendingPathComponent(suggestedFilename.isEmpty ? "見積即答CAD" : suggestedFilename)
            downloadURL = url
            completionHandler(url)
        }

        func downloadDidFinish(_ download: WKDownload) {
            guard let url = downloadURL else { return }
            DispatchQueue.main.async {
                let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                if let top = self.topVC() {
                    share.popoverPresentationController?.sourceView = top.view
                    share.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.midY, width: 1, height: 1)
                    top.present(share, animated: true)
                }
            }
        }

        func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
            call("window.toast && toast('保存できませんでした')")
        }
    }
}
