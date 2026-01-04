import React, { useState } from 'react';
import { Box } from '@chakra-ui/react';
import ConfigScreen from './screens/ConfigScreen';
import SessionScreen from './screens/SessionScreen';
import HistoryScreen from './screens/HistoryScreen';

function App() {
  const [currentScreen, setCurrentScreen] = useState('config');
  const [settings, setSettings] = useState({
    selectedCamera: '',
    prompt: 'Analyze this image and provide a concise answer to any question visible. If it contains code, provide the correct solution. Be brief and direct.',
    apiKey: '',
    maxTokens: 500,
    fontSize: 24,
    textColor: '#ffffff',
    bgColor: 'rgba(0, 0, 0, 0.8)',
    displayTimeout: 0, // 0 means stay until next response
    responseArea: { x: 10, y: 10, width: 400, height: 200 },
    model: 'gpt-4o',
    // Trigger zone settings
    triggerZoneEnabled: false,
    triggerZone: { x: 90, y: 90, width: 5, height: 5 }, // Small area bottom-right
    triggerSensitivity: 20, // Color difference threshold (0-100)
    triggerDelay: 1.0 // Seconds to wait before triggering
  });

  const handleStartSession = () => {
    setCurrentScreen('session');
  };

  const handleStopSession = () => {
    setCurrentScreen('config');
  };

  const handleOpenHistory = () => {
    setCurrentScreen('history');
  };

  const handleBackFromHistory = () => {
    setCurrentScreen('config');
  };

  const handleSettingsChange = (newSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  return (
    <Box w="100vw" h="100vh" bg="gray.900" overflow="hidden">
      {currentScreen === 'config' && (
        <ConfigScreen
          settings={settings}
          onSettingsChange={handleSettingsChange}
          onStartSession={handleStartSession}
          onOpenHistory={handleOpenHistory}
        />
      )}
      {currentScreen === 'session' && (
        <SessionScreen
          settings={settings}
          onStopSession={handleStopSession}
        />
      )}
      {currentScreen === 'history' && (
        <HistoryScreen
          onBack={handleBackFromHistory}
        />
      )}
    </Box>
  );
}

export default App;
