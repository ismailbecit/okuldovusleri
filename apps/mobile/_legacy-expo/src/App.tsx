import React, { useState, useRef } from "react";
import { View, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { HUDOverlay } from "./components/HUDOverlay";
import { FactionSelectModal } from "./components/Modals/FactionSelectModal";
import { CaptainCustomizerModal } from "./components/Modals/CaptainCustomizerModal";
import { SettingsModal } from "./components/Modals/SettingsModal";
import { MatchSummaryModal } from "./components/Modals/MatchSummaryModal";
import { GameCanvasContainer, GameCanvasContainerRef } from "./components/GameCanvasContainer";
import { triggerHaptic } from "./hooks/useHaptics";

export default function App() {
  const canvasRef = useRef<GameCanvasContainerRef>(null);

  const [gameState, setGameState] = useState<"TITLE" | "PLAYING" | "GAMEOVER">("TITLE");
  const [selectedFaction, setSelectedFaction] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("Siyah Takım Oyuna Başladı!");
  const [isMuted, setIsMuted] = useState(false);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [territoryCounts, setTerritoryCounts] = useState([1, 1, 1, 1]);
  const [totalArea, setTotalArea] = useState(256);
  const [teamKills, setTeamKills] = useState([0, 0, 0, 0]);

  // Summary Modal Text State
  const [summaryTitle, setSummaryTitle] = useState("MAÇ SONUCU");
  const [summaryDesc, setSummaryDesc] = useState("Okul bahçesinde müthiş bir mücadele yaşandı!");

  // Modal Visibility
  const [showFactionModal, setShowFactionModal] = useState(true);
  const [showCustomizerModal, setShowCustomizerModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  // Captain Customizer State
  const [captainConfig, setCaptainConfig] = useState({
    hat: "🥋",
    acc: "🕶️",
    perk: "speed",
    name: "Kaptan Ali",
  });

  // Settings state
  const [spawnRate, setSpawnRate] = useState(5);
  const [maxPop, setMaxPop] = useState(12);
  const [gameSpeed, setGameSpeed] = useState(1.0);

  const handleStartGame = (col: number) => {
    triggerHaptic("heavy");
    setSelectedFaction(col);
    setShowFactionModal(false);
    setShowSummaryModal(false);
    setGameState("PLAYING");
  };

  const handleMessage = (event: any) => {
    try {
      const data = typeof event.nativeEvent?.data === "string" ? JSON.parse(event.nativeEvent.data) : event.nativeEvent?.data;
      if (!data) return;

      if (data.type === "ENGINE_READY") {
        if (selectedFaction !== null) {
          canvasRef.current?.quitToMenu();
        }
      } else if (data.type === "STATUS_UPDATE") {
        if (data.statusMsg) setStatusMsg(data.statusMsg);
        if (data.territoryCounts) setTerritoryCounts(data.territoryCounts);
        if (data.totalArea) setTotalArea(data.totalArea);
        if (data.teamKills) setTeamKills(data.teamKills);
      } else if (data.type === "GAME_OVER") {
        if (data.teamKills) setTeamKills(data.teamKills);
        if (data.title) setSummaryTitle(data.title);
        if (data.desc) setSummaryDesc(data.desc);
        setGameState("GAMEOVER");
        setShowSummaryModal(true);
      } else if (data.type === "SELECTION_CHANGE") {
        setHasSelection(!!data.hasSelection);
      }
    } catch (e) {}
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* RTS Engine Canvas Host */}
      <GameCanvasContainer
        ref={canvasRef}
        selectedFaction={selectedFaction}
        captainConfig={captainConfig}
        settings={{ spawnRate, maxPop, gameSpeed }}
        onMessage={handleMessage}
      />

      {/* Floating React Native HUD */}
      {gameState === "PLAYING" && (
        <HUDOverlay
          statusMsg={statusMsg}
          isMuted={isMuted}
          isMultiSelect={isMultiSelect}
          territoryCounts={territoryCounts}
          totalArea={totalArea}
          hasSelection={hasSelection}
          onToggleSound={() => {
            const nextMute = !isMuted;
            setIsMuted(nextMute);
            canvasRef.current?.toggleSound(nextMute);
          }}
          onOpenSettings={() => setShowSettingsModal(true)}
          onToggleMultiSelect={() => {
            const nextMulti = !isMultiSelect;
            setIsMultiSelect(nextMulti);
            canvasRef.current?.toggleMultiSelect(nextMulti);
          }}
          onQuitToMenu={() => {
            canvasRef.current?.quitToMenu();
            setGameState("TITLE");
            setShowFactionModal(true);
          }}
          onUseAbility={(ability) => {
            canvasRef.current?.useAbility(ability);
          }}
          onSendEmoji={(emoji) => {
            canvasRef.current?.sendEmoji(emoji);
          }}
          onCancelSelection={() => {
            canvasRef.current?.cancelSelection();
            setHasSelection(false);
          }}
        />
      )}

      {/* Native Modals */}
      <FactionSelectModal
        visible={showFactionModal}
        onSelectFaction={handleStartGame}
        onOpenCustomizer={() => setShowCustomizerModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      <CaptainCustomizerModal
        visible={showCustomizerModal}
        onSave={(config) => {
          triggerHaptic("success");
          setCaptainConfig(config);
          setShowCustomizerModal(false);
          setStatusMsg(`👑 Kaptan ${config.name} Hazır!`);
        }}
      />

      <SettingsModal
        visible={showSettingsModal}
        spawnRate={spawnRate}
        maxPop={maxPop}
        gameSpeed={gameSpeed}
        onUpdateSpawnRate={(val) => {
          setSpawnRate(val);
          canvasRef.current?.updateSettings({ spawnRate: val, maxPop, gameSpeed });
        }}
        onUpdateMaxPop={(val) => {
          setMaxPop(val);
          canvasRef.current?.updateSettings({ spawnRate, maxPop: val, gameSpeed });
        }}
        onUpdateGameSpeed={(val) => {
          setGameSpeed(val);
          canvasRef.current?.updateSettings({ spawnRate, maxPop, gameSpeed: val });
        }}
        onClose={() => setShowSettingsModal(false)}
      />

      <MatchSummaryModal
        visible={showSummaryModal}
        title={summaryTitle}
        desc={summaryDesc}
        teamKills={teamKills}
        onRestart={() => {
          setShowSummaryModal(false);
          setShowFactionModal(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0e17",
  },
});
