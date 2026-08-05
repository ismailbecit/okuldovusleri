import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { triggerHaptic } from "../../hooks/useHaptics";

interface SettingsModalProps {
  visible: boolean;
  spawnRate: number;
  maxPop: number;
  gameSpeed: number;
  onUpdateSpawnRate: (val: number) => void;
  onUpdateMaxPop: (val: number) => void;
  onUpdateGameSpeed: (val: number) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  spawnRate,
  maxPop,
  gameSpeed,
  onUpdateSpawnRate,
  onUpdateMaxPop,
  onUpdateGameSpeed,
  onClose,
}) => {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>⚙️ OYUN AYARLARI</Text>

        <View style={styles.group}>
          <Text style={styles.label}>⏱️ Doğma Süresi:</Text>
          <View style={styles.row}>
            {[
              { val: 5, label: "Normal (5s)" },
              { val: 2, label: "Hızlı (2s)" },
              { val: 10, label: "Zor (10s)" },
            ].map((item) => (
              <TouchableOpacity
                key={item.val}
                style={[styles.btn, spawnRate === item.val && styles.btnActive]}
                onPress={() => {
                  triggerHaptic("light");
                  onUpdateSpawnRate(item.val);
                }}
              >
                <Text style={styles.btnText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>👥 Nüfus Sınırı:</Text>
          <View style={styles.row}>
            {[8, 12, 20].map((val) => (
              <TouchableOpacity
                key={val}
                style={[styles.btn, maxPop === val && styles.btnActive]}
                onPress={() => {
                  triggerHaptic("light");
                  onUpdateMaxPop(val);
                }}
              >
                <Text style={styles.btnText}>{val} Kişi</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>⚡ Oyun Temposu:</Text>
          <View style={styles.row}>
            {[
              { val: 1.0, label: "1.0x Normal" },
              { val: 1.5, label: "1.5x Turbo" },
            ].map((item) => (
              <TouchableOpacity
                key={item.val}
                style={[styles.btn, gameSpeed === item.val && styles.btnActive]}
                onPress={() => {
                  triggerHaptic("light");
                  onUpdateGameSpeed(item.val);
                }}
              >
                <Text style={styles.btnText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity style={styles.btnClose} onPress={onClose}>
          <Text style={styles.btnCloseText}>KAYDET & KAPAT</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(5, 8, 15, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    zIndex: 120,
  },
  card: {
    backgroundColor: "rgba(15, 23, 42, 0.96)",
    borderColor: "rgba(251, 191, 36, 0.3)",
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 20,
    width: "100%",
    maxWidth: 440,
    alignItems: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: "#fbbf24",
    marginBottom: 16,
  },
  group: {
    width: "100%",
    marginBottom: 12,
  },
  label: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  btn: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  btnActive: {
    backgroundColor: "#2563eb",
    borderColor: "#60a5fa",
  },
  btnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  btnClose: {
    backgroundColor: "#2563eb",
    paddingVertical: 10,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginTop: 8,
  },
  btnCloseText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 12,
  },
});
