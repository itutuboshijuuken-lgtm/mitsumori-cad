// App.swift — 見積即答CAD の iPhone アプリの入口
import SwiftUI

@main
struct MitsumoriCADApp: App {
    var body: some Scene {
        WindowGroup {
            WebScreen()
                .ignoresSafeArea()          // ページ側が viewport-fit=cover で、ノッチ・下のバーをよけている
                .background(Color.white)
        }
    }
}
