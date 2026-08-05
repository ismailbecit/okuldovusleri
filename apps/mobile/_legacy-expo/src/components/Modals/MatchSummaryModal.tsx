import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { triggerHaptic } from "../../hooks/useHaptics";

interface MatchSummaryModalProps {
  visible: boolean;
  title: string;
  desc: string;
  teamKills: number[];
  onRestart: () => void;
}

export const MatchSummaryModal: React.FC<MatchSummaryModalProps> = ({
  visible,
  title,
  desc,
  teamKills,
  onRestart,
}) => {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.desc}>{desc}</Text>

        {/* MVP Stats Card */}
        <View style={styles.mvpBox}>
          <Text style={styles.mvpBadge}>⭐ MAÇIN EN DEĞERLİ ÖĞRENCİSİ (MVP)</Text>
          <Text style={styles.mvpDetails}>🏆 Sahada Kahramanca Mücadele Edildi!</Text>
        </View>

        {/* Leaderboard Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { borderLeftColor: "#334155" }]}>
            <Text style={styles.teamName}>🥋 Siyah</Text>
            <Text style={styles.killsText}>{teamKills[0] || 0} Nakavt</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: "#10b981" }]}>
            <Text style={styles.teamName}>🏃 Yeşil</Text>
            <Text style={styles.killsText}>{teamKills[1] || 0} Nakavt</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: "#f59e0b" }]}>
            <Text style={styles.teamName}>🛡️ Sarı</Text>
            <Text style={styles.killsText}>{teamKills[2] || 0} Nakavt</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: "#8b5cf6" }]}>
            <Text style={styles.teamName}>🥊 Mor</Text>
            <Text style={styles.killsText}>{teamKills[3] || 0} Nakavt</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => {
            triggerHaptic("success");
            onRestart();
          }}
        >
          <Text style={styles.btnText}>TEKRAR OYNA</Text>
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
    zIndex: 130,
  },
  card: {
    backgroundColor: "rgba(15, 23, 42, 0.96)",
    borderColor: "#fbbf24",
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 20,
    width: "100%",
    maxWidth: 440,
    alignItems: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fbbf24",
    marginBottom: 4,
  },
  desc: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 12,
  },
  mvpBox: {
    backgroundColor: "rgba(251, 191, 36, 0.15)",
    borderColor: "#fbbf24",
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    width: "100%",
    alignItems: "center",
    marginBottom: 12,
  },
  mvpBadge: {
    color: "#fbbf24",
    fontSize: 9,
    fontWeight: "800",
  },
  mvpDetails: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    width: "100%",
    marginBottom: 16,
  },
  statCard: {
    width: "48%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderLeftWidth: 4,
    borderRadius: 8,
    padding: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  teamName: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "700",
  },
  killsText: {
    color: "#fbbf24",
    fontSize: 11,
    fontWeight: "800",
  },
  btnPrimary: {
    backgroundColor: "#2563eb",
    paddingVertical: 10,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  btnText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 12,
  },
});
