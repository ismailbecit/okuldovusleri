import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { triggerHaptic } from "../../hooks/useHaptics";

interface CaptainCustomizerModalProps {
  visible: boolean;
  onSave: (config: { hat: string; acc: string; perk: string; name: string }) => void;
}

export const CaptainCustomizerModal: React.FC<CaptainCustomizerModalProps> = ({
  visible,
  onSave,
}) => {
  const [hat, setHat] = useState("🥋");
  const [acc, setAcc] = useState("🕶️");
  const [perk, setPerk] = useState("speed");
  const [name, setName] = useState("Kaptan Ali");

  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>✨ KARAKTER LABORATUVARI</Text>
        <Text style={styles.sub}>Kendi Kaptan Öğrencini Giydir ve Özel Yeteneğini Seç!</Text>

        {/* Avatar Preview */}
        <View style={styles.avatarPreview}>
          <Text style={styles.avatarEmoji}>{hat}</Text>
          <View style={styles.accBadge}>
            <Text style={{ fontSize: 18 }}>{acc}</Text>
          </View>
          <TextInput
            style={styles.nameInput}
            value={name}
            onChangeText={setName}
            maxLength={12}
            placeholder="Öğrenci Adı..."
            placeholderTextColor="#94a3b8"
          />
        </View>

        {/* Options */}
        <View style={styles.optionsSection}>
          <Text style={styles.label}>👒 Şapka & Saç Stili:</Text>
          <View style={styles.row}>
            {["🥋", "👑", "🧢", "🎓", "🎧"].map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.btnOpt, hat === item && styles.btnOptActive]}
                onPress={() => {
                  triggerHaptic("light");
                  setHat(item);
                }}
              >
                <Text style={styles.optText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 10 }]}>🕶️ Aksesuar & Gözlük:</Text>
          <View style={styles.row}>
            {["🕶️", "🥊", "🎒", "⚡"].map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.btnOpt, acc === item && styles.btnOptActive]}
                onPress={() => {
                  triggerHaptic("light");
                  setAcc(item);
                }}
              >
                <Text style={styles.optText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 10 }]}>⭐ Kaptan Özel Yeteneği:</Text>
          <View style={styles.row}>
            {[
              { id: "speed", label: "🏃 +%30 Hız" },
              { id: "power", label: "🥊 +3 Yumruk" },
              { id: "hp", label: "🛡️ +15 Can" },
            ].map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.btnOpt, perk === item.id && styles.btnOptActive]}
                onPress={() => {
                  triggerHaptic("light");
                  setPerk(item.id);
                }}
              >
                <Text style={styles.optText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => {
            triggerHaptic("success");
            onSave({ hat, acc, perk, name });
          }}
        >
          <Text style={styles.btnPrimaryText}>KAYDET & BAŞLA</Text>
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
    zIndex: 110,
  },
  card: {
    backgroundColor: "rgba(15, 23, 42, 0.96)",
    borderColor: "rgba(251, 191, 36, 0.3)",
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 20,
    width: "100%",
    maxWidth: 480,
    alignItems: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: "#fbbf24",
    marginBottom: 2,
  },
  sub: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 12,
  },
  avatarPreview: {
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    borderColor: "#3b82f6",
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    width: "100%",
    position: "relative",
    marginBottom: 12,
  },
  avatarEmoji: {
    fontSize: 36,
  },
  accBadge: {
    position: "absolute",
    top: 8,
    right: 12,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    borderColor: "#fbbf24",
    borderWidth: 1,
    borderRadius: 16,
    padding: 4,
  },
  nameInput: {
    backgroundColor: "rgba(15, 23, 42, 0.9)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
    width: 140,
  },
  optionsSection: {
    width: "100%",
    marginBottom: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "#e2e8f0",
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  btnOpt: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  btnOptActive: {
    backgroundColor: "#3b82f6",
    borderColor: "#60a5fa",
  },
  optText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "600",
  },
  btnPrimary: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
  },
  btnPrimaryText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 12,
  },
});
