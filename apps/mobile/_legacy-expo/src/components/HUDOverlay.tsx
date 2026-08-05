import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { triggerHaptic } from "../hooks/useHaptics";

interface HUDOverlayProps {
  statusMsg: string;
  isMuted: boolean;
  isMultiSelect: boolean;
  territoryCounts: number[];
  totalArea: number;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onToggleMultiSelect: () => void;
  onQuitToMenu: () => void;
  onUseAbility: (ability: string) => void;
  onSendEmoji: (emoji: string) => void;
  onCancelSelection: () => void;
  hasSelection: boolean;
}

export const HUDOverlay: React.FC<HUDOverlayProps> = ({
  statusMsg,
  isMuted,
  isMultiSelect,
  territoryCounts,
  totalArea,
  onToggleSound,
  onOpenSettings,
  onToggleMultiSelect,
  onQuitToMenu,
  onUseAbility,
  onSendEmoji,
  onCancelSelection,
  hasSelection,
}) => {
  const safeTotal = totalArea || 1;
  const blackWidth = `${(territoryCounts[0] / safeTotal) * 100}%` as any;
  const greenWidth = `${(territoryCounts[1] / safeTotal) * 100}%` as any;
  const yellowWidth = `${(territoryCounts[2] / safeTotal) * 100}%` as any;
  const purpleWidth = `${(territoryCounts[3] / safeTotal) * 100}%` as any;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {/* Top Header Controls & Live Territory Bar */}
      <View style={styles.topBar}>
        <View style={styles.leftControls}>
          <TouchableOpacity
            style={styles.btnHud}
            onPress={() => {
              triggerHaptic("light");
              onToggleSound();
            }}
          >
            <Text style={styles.btnText}>{isMuted ? "🔇" : "🔊"}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnHud}
            onPress={() => {
              triggerHaptic("light");
              onOpenSettings();
            }}
          >
            <Text style={styles.btnText}>⚙️</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnHud, isMultiSelect && styles.btnMultiActive]}
            onPress={() => {
              triggerHaptic("medium");
              onToggleMultiSelect();
            }}
          >
            <Text style={[styles.btnText, isMultiSelect && styles.textWhite]}>
              📦 ÇOKLU SEÇ
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btnHud, styles.btnQuit]}
            onPress={() => {
              triggerHaptic("warning");
              onQuitToMenu();
            }}
          >
            <Text style={styles.btnText}>🚪 MENÜ</Text>
          </TouchableOpacity>
        </View>

        {/* Live Territory Status Pill & Bar */}
        <View style={styles.centerGroup}>
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>{statusMsg}</Text>
          </View>
          <View style={styles.territoryBarContainer}>
            <View style={[styles.barSegment, { width: blackWidth, backgroundColor: "#334155" }]} />
            <View style={[styles.barSegment, { width: greenWidth, backgroundColor: "#10b981" }]} />
            <View style={[styles.barSegment, { width: yellowWidth, backgroundColor: "#f59e0b" }]} />
            <View style={[styles.barSegment, { width: purpleWidth, backgroundColor: "#8b5cf6" }]} />
          </View>
        </View>

        <View style={styles.rightControls}>
          {hasSelection && (
            <TouchableOpacity
              style={[styles.btnHud, styles.btnCancel]}
              onPress={() => {
                triggerHaptic("light");
                onCancelSelection();
              }}
            >
              <Text style={styles.textWhite}>✖ İPTAL</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Bottom Ability Power-up Bar */}
      <View style={styles.bottomAbilities}>
        <TouchableOpacity
          style={styles.btnAbility}
          onPress={() => {
            triggerHaptic("heavy");
            onUseAbility("frenzy");
          }}
        >
          <Text style={styles.abilityIcon}>🔥</Text>
          <Text style={styles.abilityName}>ÇILGINLIK</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnAbility}
          onPress={() => {
            triggerHaptic("heavy");
            onUseAbility("shield");
          }}
        >
          <Text style={styles.abilityIcon}>🛡️</Text>
          <Text style={styles.abilityName}>KALKAN</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnAbility}
          onPress={() => {
            triggerHaptic("medium");
            onUseAbility("rally");
          }}
        >
          <Text style={styles.abilityIcon}>⚡</Text>
          <Text style={styles.abilityName}>TOPLANIN</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnAbility}
          onPress={() => {
            triggerHaptic("success");
            onUseAbility("heal");
          }}
        >
          <Text style={styles.abilityIcon}>🏥</Text>
          <Text style={styles.abilityName}>ŞİFA</Text>
        </TouchableOpacity>
      </View>

      {/* Vertical Right Emoji Reaction Panel */}
      <View style={styles.rightEmojis}>
        {["🔥", "⚡", "🛡️", "👑", "😂", "💩"].map((emoji) => (
          <TouchableOpacity
            key={emoji}
            style={styles.btnEmoji}
            onPress={() => {
              triggerHaptic("light");
              onSendEmoji(emoji);
            }}
          >
            <Text style={styles.emojiText}>{emoji}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },
  leftControls: {
    flexDirection: "row",
    gap: 8,
  },
  centerGroup: {
    alignItems: "center",
    gap: 4,
  },
  rightControls: {
    flexDirection: "row",
  },
  btnHud: {
    backgroundColor: "rgba(18, 24, 38, 0.85)",
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
    height: 38,
    minWidth: 38,
    paddingHorizontal: 10,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  btnMultiActive: {
    backgroundColor: "#2563eb",
    borderColor: "#60a5fa",
  },
  btnQuit: {
    backgroundColor: "rgba(239, 68, 68, 0.3)",
    borderColor: "rgba(239, 68, 68, 0.5)",
  },
  btnCancel: {
    backgroundColor: "#ef4444",
  },
  btnText: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "700",
  },
  textWhite: {
    color: "#ffffff",
    fontWeight: "800",
  },
  statusPill: {
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 18,
  },
  statusPillText: {
    color: "#fbbf24",
    fontSize: 11,
    fontWeight: "700",
  },
  territoryBarContainer: {
    flexDirection: "row",
    width: 150,
    height: 6,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    borderRadius: 3,
    overflow: "hidden",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
  },
  barSegment: {
    height: "100%",
  },
  bottomAbilities: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    flexDirection: "row",
    gap: 10,
  },
  btnAbility: {
    backgroundColor: "rgba(15, 23, 42, 0.9)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 64,
  },
  abilityIcon: {
    fontSize: 18,
  },
  abilityName: {
    fontSize: 9,
    fontWeight: "800",
    color: "#fbbf24",
    marginTop: 2,
  },
  rightEmojis: {
    position: "absolute",
    right: 14,
    top: "35%",
    gap: 8,
  },
  btnEmoji: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(15, 23, 42, 0.85)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emojiText: {
    fontSize: 18,
  },
});
