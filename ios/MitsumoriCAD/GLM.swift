// GLM.swift — ボッシュのレーザー距離計（GLM 50-27 CG など、Bluetooth 付きの「C」の機種）と直接つなぐ
//
// やりとりの中身（外の人が解析して公開している物と同じ。ボッシュの MeasureOn アプリと同じ通り道）
//   つなぐ先（サービス）    : 02A6C0D0-0451-4000-B000-FB3210111989
//   やりとりする所（特性）  : 02A6C0D1-0451-4000-B000-FB3210111989
//   つないだら最初に送る合図 : C0 55 02 01 00 1A（測るたびに数字を送ってもらう設定）
//   測った数字の形          : C0 55 10 06 で始まる。8〜11バイト目（0から数えて7〜10）が m の数（小数・リトルエンディアン）
//
// 見積即答CAD（WebView の中）とは、WebView.swift がつなぐ。

import Foundation
import CoreBluetooth

final class GLM: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
    static let service = CBUUID(string: "02A6C0D0-0451-4000-B000-FB3210111989")
    static let chara = CBUUID(string: "02A6C0D1-0451-4000-B000-FB3210111989")
    private static let syncOn: [UInt8] = [0xC0, 0x55, 0x02, 0x01, 0x00, 0x1A]
    private static let lastKey = "glm.lastPeripheral"

    /// 状態が変わった時（state: "scan" 探している / "on" つながった / "off" 切れた / "ng" 使えない、msg: 画面に出す言葉）
    var onStatus: ((String, String) -> Void)?
    /// 測った時（mm）
    var onMeasure: ((Double) -> Void)?

    private var central: CBCentralManager?
    private var peri: CBPeripheral?
    private var chr: CBCharacteristic?
    private var want = false   // つなぎたい（待ち受け中）か

    func start() {
        want = true
        if central == nil {
            central = CBCentralManager(delegate: self, queue: .main)   // 初めての時、iPhone が Bluetooth の許可を聞く
        } else {
            go()
        }
    }

    func stop() {
        want = false
        central?.stopScan()
        if let p = peri { central?.cancelPeripheralConnection(p) }
        peri = nil; chr = nil
        onStatus?("off", "距離計との接続を切りました")
    }

    private func go() {
        guard want, let c = central else { return }
        guard c.state == .poweredOn else { report(c.state); return }
        if let p = peri, p.state == .connected, chr != nil {
            onStatus?("on", "つながっています（" + (p.name ?? "距離計") + "）。測ると数字が入ります")
            return
        }
        // 前につないだ距離計があれば、それへ
        if let s = UserDefaults.standard.string(forKey: GLM.lastKey), let id = UUID(uuidString: s),
           let p = c.retrievePeripherals(withIdentifiers: [id]).first {
            connect(p); return
        }
        if let p = c.retrieveConnectedPeripherals(withServices: [GLM.service]).first { connect(p); return }
        onStatus?("scan", "距離計を探しています…（距離計の電源を入れて、Bluetooth のボタンを押してください）")
        c.scanForPeripherals(withServices: nil, options: [CBCentralManagerScanOptionAllowDuplicatesKey: false])
    }

    private func connect(_ p: CBPeripheral) {
        central?.stopScan()
        peri = p
        p.delegate = self
        onStatus?("scan", "距離計につないでいます…")
        central?.connect(p, options: nil)
    }

    private func report(_ s: CBManagerState) {
        switch s {
        case .poweredOff: onStatus?("ng", "iPhone の Bluetooth が切れています（コントロールセンターで入れてください）")
        case .unauthorized: onStatus?("ng", "Bluetooth の許可がありません（設定 → 見積即答CAD → Bluetooth を入れてください）")
        case .unsupported: onStatus?("ng", "この機械は Bluetooth が使えません")
        default: break
        }
    }

    // MARK: CBCentralManagerDelegate

    func centralManagerDidUpdateState(_ c: CBCentralManager) {
        if c.state == .poweredOn { go() } else { report(c.state) }
    }

    func centralManager(_ c: CBCentralManager, didDiscover p: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
        let svcs = (advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID]) ?? []
        let name = (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? p.name ?? ""
        let up = name.uppercased()
        if svcs.contains(GLM.service) || up.contains("GLM") || up.contains("BOSCH") || up.contains("PLR") {
            connect(p)
        }
    }

    func centralManager(_ c: CBCentralManager, didConnect p: CBPeripheral) {
        UserDefaults.standard.set(p.identifier.uuidString, forKey: GLM.lastKey)
        p.discoverServices([GLM.service])
    }

    func centralManager(_ c: CBCentralManager, didFailToConnect p: CBPeripheral, error: Error?) {
        retry("つなげませんでした。もう一度探します")
    }

    func centralManager(_ c: CBCentralManager, didDisconnectPeripheral p: CBPeripheral, error: Error?) {
        chr = nil
        retry("距離計との接続が切れました（距離計の電源が切れた時など）。もう一度探します")
    }

    private func retry(_ msg: String) {
        guard want else { return }
        onStatus?("scan", msg)
        peri = nil
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in self?.go() }
    }

    // MARK: CBPeripheralDelegate

    func peripheral(_ p: CBPeripheral, didDiscoverServices error: Error?) {
        guard let s = p.services?.first(where: { $0.uuid == GLM.service }) else {
            // 違う機械だった（覚えていた物も消す）
            UserDefaults.standard.removeObject(forKey: GLM.lastKey)
            central?.cancelPeripheralConnection(p)
            return
        }
        p.discoverCharacteristics([GLM.chara], for: s)
    }

    func peripheral(_ p: CBPeripheral, didDiscoverCharacteristicsFor s: CBService, error: Error?) {
        guard let c = s.characteristics?.first(where: { $0.uuid == GLM.chara }) else { return }
        chr = c
        p.setNotifyValue(true, for: c)
    }

    func peripheral(_ p: CBPeripheral, didUpdateNotificationStateFor c: CBCharacteristic, error: Error?) {
        guard c.uuid == GLM.chara else { return }
        let type: CBCharacteristicWriteType = c.properties.contains(.write) ? .withResponse : .withoutResponse
        p.writeValue(Data(GLM.syncOn), for: c, type: type)
        onStatus?("on", "つながりました（" + (p.name ?? "距離計") + "）。測ると数字が入ります")
    }

    func peripheral(_ p: CBPeripheral, didUpdateValueFor c: CBCharacteristic, error: Error?) {
        guard let d = c.value, d.count >= 11 else { return }
        let b = [UInt8](d)
        guard b[0] == 0xC0, b[1] == 0x55, b[2] == 0x10, b[3] == 0x06 else { return }
        let bits = UInt32(b[7]) | (UInt32(b[8]) << 8) | (UInt32(b[9]) << 16) | (UInt32(b[10]) << 24)
        let m = Double(Float(bitPattern: bits))
        guard m.isFinite, m > 0, m < 300 else { return }
        onMeasure?((m * 1000).rounded())
    }
}
