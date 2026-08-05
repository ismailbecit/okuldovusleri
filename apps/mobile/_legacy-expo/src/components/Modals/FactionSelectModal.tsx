import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { triggerHaptic } from "../../hooks/useHaptics";

interface FactionSelectModalProps {
  visible: boolean;
  onSelectFaction: (col: number) => void;
  onOpenCustomizer: () => void;
  onOpenSettings: () => void;
}

export const FactionSelectModal: React.FC<FactionSelectModalProps> = ({
  visible,
  onSelectFaction,
  onOpenCustomizer,
  onOpenSettings,
}) => {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.brandTitle}>
          <Text style={styles.brandIcon}>🏫</Text>
          <Text style={styles.brandText}>OKUL DÖVÜŞLERİ</Text>
        </View>
        <Text style={styles.desc}>
          Tarafını seç, müdürün odasını ele geçir ve okul bahçesini yönet!
        </Text>

        <View style={styles.grid}>
          {/* Siyah Takım */}
          <TouchableOpacity
            style={styles.factionCard}
            onPress={() => {
              triggerHaptic("medium");
              onSelectFaction(0);
            }}
          >
            <View style={[styles.badge, { backgroundColor: "#334155" }]}>
              <Text style={styles.badgeText}>SİYAH</Text>
            </View>
            <Text style={styles.factionIcon}>🥋</Text>
            <Text style={styles.factionTitle}>SİYAH TAKIM</Text>
            <Text style={styles.statText}>CAN: <Text style={styles.statGold}>20 HP</Text></Text>
            <Text style={styles.statText}>HASAR: <Text style={styles.statGold}>4 DMG</Text></Text>
          </TouchableOpacity>

          {/* Yeşil Takım */}
          <TouchableOpacity
            style={styles.factionCard}
            onPress={() => {
              triggerHaptic("medium");
              onSelectFaction(1);
            }}
          >
            <View style={[styles.badge, { backgroundColor: "#10b981" }]}>
              <Text style={styles.badgeText}>YEŞİL</Text>
            </View>
            <Text style={styles.factionIcon}>🏃</Text>
            <Text style={styles.factionTitle}>YEŞİL TAKIM</Text>
            <Text style={styles.statText}>CAN: <Text style={styles.statGold}>10 HP</Text></Text>
            <Text style={styles.statText}>DOĞMA: <Text style={styles.statGold}>3x HIZLI</Text></Text>
          </TouchableOpacity>

          {/* Sarı Takım */}
          <TouchableOpacity
            style={styles.factionCard}
            onPress={() => {
              triggerHaptic("medium");
              onSelectFaction(2);
            }}
          >
            <View style={[styles.badge, { backgroundColor: "#f59e0b" }]}>
              <Text style={[styles.badgeText, { color: "#000" }]}>SARI</Text>
            </View>
            <Text style={styles.factionIcon}>🛡️</Text>
            <Text style={styles.factionTitle}>SARI TAKIM</Text>
            <Text style={styles.statText}>CAN: <Text style={styles.statGold}>25 HP (TANK)</Text></Text>
            <Text style={styles.statText}>HASAR: <Text style={styles.statGold}>3 DMG</Text></Text>
          </TouchableOpacity>

          {/* Mor Takım */}
          <TouchableOpacity
            style={styles.factionCard}
            onPress={() => {
              triggerHaptic("medium");
              onSelectFaction(3);
            }}
          >
            <View style={[styles.badge, { backgroundColor: "#8b5cf6" }]}>
              <Text style={styles.badgeText}>MOR</Text>
            </View>
            <Text style={styles.factionIcon}>🥊</Text>
            <Text style={styles.factionTitle}>MOR TAKIM</Text>
            <Text style={styles.statText}>CAN: <Text style={styles.statGold}>15 HP</Text></Text>
            <Text style={styles.statText}>HASAR: <Text style={styles.statGold}>5 DMG</Text></Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomRow}>
          <TouchableOpacity style={styles.btnSecondary} onPress={onOpenCustomizer}>
            <Text style={styles.btnSecondaryText}>✨ KARAKTERİNİ TASARLA</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnSecondary} onPress={onOpenSettings}>
            <Text style={styles.btnSecondaryText}>⚙️ OYUN AYARLARI</Text>
          </TouchableOpacity>
        </View>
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
    zIndex: 100,
  },
  card: {
    backgroundColor: "rgba(15, 23, 42, 0.96)",
    borderColor: "rgba(251, 191, 36, 0.3)",
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 20,
    width: "100%",
    maxWidth: 540,
    alignItems: "center",
  },
  brandTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  brandIcon: {
    fontSize: 28,
  },
  brandText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#fbbf24",
    letterSpacing: 1,
  },
  desc: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 16,
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
    width: "100%",
  },
  factionCard: {
    width: "48%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: 6,
    right: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "800",
  },
  factionIcon: {
    fontSize: 28,
    marginTop: 4,
  },
  factionTitle: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "800",
    marginVertical: 4,
  },
  statText: {
    color: "#94a3b8",
    fontSize: 10,
  },
  statGold: {
    color: "#fbbf24",
    fontWeight: "700",
  },
  bottomRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  btnSecondary: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  btnSecondaryText: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "700",
  },
});
