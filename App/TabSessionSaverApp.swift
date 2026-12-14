import SwiftUI

@main
struct TabSessionSaverApp: App {
    var body: some Scene {
        WindowGroup {
            VStack(spacing: 16) {
                Text("Tab Session Saver")
                    .font(.title2).bold()
                Text("設定 > Safari > 機能拡張 で「Tab Session Saver」をオンにし、すべてのWebサイトへのアクセスを許可してください。")
                    .multilineTextAlignment(.center)
                    .foregroundColor(.secondary)
            }
            .padding(24)
        }
    }
}
