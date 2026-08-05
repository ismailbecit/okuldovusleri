import UIKit
import Capacitor
import WebKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        let darkBg = UIColor(red: 9/255.0, green: 13/255.0, blue: 22/255.0, alpha: 1.0)

        window = UIWindow(windowScene: windowScene)
        window?.backgroundColor = darkBg

        let bridgeVC = CAPBridgeViewController()
        bridgeVC.view.backgroundColor = darkBg

        window?.rootViewController = bridgeVC
        window?.makeKeyAndVisible()

        // Configure Native WKWebView for High Performance RTS Gaming
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
            if let webView = bridgeVC.webView {
                webView.isOpaque = false
                webView.backgroundColor = darkBg
                webView.scrollView.backgroundColor = darkBg
                webView.scrollView.isScrollEnabled = false
                webView.scrollView.bounces = false
                webView.scrollView.contentInsetAdjustmentBehavior = .never
            }
        }

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
