import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Box, HStack, IconButton, Spinner, Text, useToast } from '@chakra-ui/react';
import { FaCamera, FaStop } from 'react-icons/fa';
import DraggableButton from '../components/DraggableButton';
import ResponseOverlay from '../components/ResponseOverlay';
import { getVideoStream, stopVideoStream, captureFrame, isAreaUniform } from '../utils/webcamUtils';
import { analyzeImage } from '../services/openaiService';
import { addHistoryEntry } from '../services/historyDB';

function SessionScreen({ settings, onStopSession }) {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [response, setResponse] = useState('');
  const [totalTokens, setTotalTokens] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const toast = useToast();

  // Trigger zone detection state
  const [triggerProgress, setTriggerProgress] = useState(0);
  const triggerStartTime = useRef(null);
  const isTriggering = useRef(false);

  useEffect(() => {
    startCamera();
    enterFullscreen();

    return () => {
      if (stream) {
        stopVideoStream(stream);
      }
      exitFullscreen();
    };
  }, []);

  const startCamera = async () => {
    try {
      const newStream = await getVideoStream(settings.selectedCamera);
      setStream(newStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }
    } catch (error) {
      setError('Failed to access camera');
      toast({
        title: 'Camera Error',
        description: 'Failed to access camera. Please check permissions.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const enterFullscreen = async () => {
    if (window.electronAPI) {
      await window.electronAPI.enterFullscreen();
    } else {
      // Fallback for browser
      document.documentElement.requestFullscreen?.();
    }
  };

  const exitFullscreen = async () => {
    if (window.electronAPI) {
      await window.electronAPI.exitFullscreen();
    } else {
      document.exitFullscreen?.();
    }
  };

  const handleTrigger = useCallback(async () => {
    if (isLoading || !videoRef.current) return;

    setIsLoading(true);
    setError(null);

    try {
      // Capture frame from video
      const base64Image = captureFrame(videoRef.current);

      // Send to OpenAI
      const aiResult = await analyzeImage(
        base64Image,
        settings.prompt,
        settings.apiKey,
        settings.maxTokens,
        settings.model
      );

      setResponse(aiResult.text);
      setTotalTokens(aiResult.totalTokens);

      // Save to history
      try {
        await addHistoryEntry(base64Image, settings.prompt, aiResult.text);
      } catch (historyError) {
        console.error('Failed to save to history:', historyError);
      }
    } catch (error) {
      console.error('Analysis error:', error);
      setError(error.message);
      toast({
        title: 'Analysis Error',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, settings, toast]);

  const handleStop = useCallback(() => {
    if (stream) {
      stopVideoStream(stream);
    }
    onStopSession();
  }, [stream, onStopSession]);

  const handleResponseTimeout = useCallback(() => {
    setResponse('');
  }, []);

  // Keyboard shortcut for trigger
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.code === 'Space' || e.code === 'F1') {
        e.preventDefault();
        handleTrigger();
      } else if (e.code === 'Escape') {
        handleStop();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleTrigger, handleStop]);

  // Trigger zone detection loop
  useEffect(() => {
    if (!settings.triggerZoneEnabled || !settings.triggerZone) return;

    const checkInterval = 100; // Check every 100ms
    
    const intervalId = setInterval(() => {
      if (!videoRef.current || isLoading || isTriggering.current) return;

      const isUniform = isAreaUniform(
        videoRef.current, 
        settings.triggerZone, 
        settings.triggerSensitivity
      );

      if (!isUniform) {
        // Something is in the trigger zone
        if (!triggerStartTime.current) {
          triggerStartTime.current = Date.now();
        }
        
        const elapsed = (Date.now() - triggerStartTime.current) / 1000;
        const progress = Math.min(elapsed / settings.triggerDelay, 1);
        setTriggerProgress(progress);

        if (elapsed >= settings.triggerDelay) {
          // Trigger!
          isTriggering.current = true;
          triggerStartTime.current = null;
          setTriggerProgress(0);
          
          handleTrigger().finally(() => {
            isTriggering.current = false;
          });
        }
      } else {
        // Area is uniform again - reset
        if (triggerStartTime.current) {
          triggerStartTime.current = null;
          setTriggerProgress(0);
        }
      }
    }, checkInterval);

    return () => clearInterval(intervalId);
  }, [settings.triggerZoneEnabled, settings.triggerZone, settings.triggerSensitivity, settings.triggerDelay, isLoading, handleTrigger]);

  return (
    <Box
      position="relative"
      w="100vw"
      h="100vh"
      bg="black"
      overflow="hidden"
    >
      {/* Fullscreen Video */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain'
        }}
      />

      {/* Trigger Zone Indicator */}
      {settings.triggerZoneEnabled && settings.triggerZone && (
        <Box
          position="absolute"
          left={`${settings.triggerZone.x}%`}
          top={`${settings.triggerZone.y}%`}
          width={`${settings.triggerZone.width}%`}
          height={`${settings.triggerZone.height}%`}
          border="2px solid"
          borderColor={triggerProgress > 0 ? 'purple.400' : 'purple.500'}
          bg={triggerProgress > 0 ? `rgba(147, 112, 219, ${0.3 + triggerProgress * 0.4})` : 'rgba(147, 112, 219, 0.2)'}
          pointerEvents="none"
          borderRadius="sm"
          transition="all 0.1s"
        >
          {/* Progress bar inside trigger zone */}
          {triggerProgress > 0 && (
            <Box
              position="absolute"
              bottom={0}
              left={0}
              width={`${triggerProgress * 100}%`}
              height="4px"
              bg="purple.400"
              transition="width 0.1s"
            />
          )}
        </Box>
      )}

      {/* Response Overlay */}
      {response && !error && (
        <ResponseOverlay
          response={response}
          totalTokens={totalTokens}
          area={settings.responseArea}
          fontSize={settings.fontSize}
          textColor={settings.textColor}
          bgColor={settings.bgColor}
          timeout={settings.displayTimeout}
          onTimeout={handleResponseTimeout}
        />
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <Box
          position="absolute"
          top="50%"
          left="50%"
          transform="translate(-50%, -50%)"
          bg="blackAlpha.700"
          p={6}
          borderRadius="xl"
          display="flex"
          flexDirection="column"
          alignItems="center"
          gap={3}
        >
          <Spinner size="xl" color="brand.400" thickness="4px" />
          <Text color="white" fontSize="lg">Analyzing...</Text>
        </Box>
      )}

      {/* Error Display */}
      {error && (
        <Box
          position="absolute"
          top="50%"
          left="50%"
          transform="translate(-50%, -50%)"
          bg="red.900"
          p={6}
          borderRadius="xl"
          maxW="400px"
        >
          <Text color="white" fontSize="lg" textAlign="center">
            {error}
          </Text>
        </Box>
      )}

      {/* Draggable Controls Panel */}
      <DraggableButton
        initialPosition={{ x: 20, y: window.innerHeight - 80 }}
      >
        <HStack spacing={1} bg="blackAlpha.800" p={2} borderRadius="lg" boxShadow="lg">
          <IconButton
            icon={<FaCamera />}
            onClick={handleTrigger}
            colorScheme="green"
            size="md"
            isDisabled={isLoading}
            aria-label="Capture"
            title="Capture (Space)"
          />
          <IconButton
            icon={<FaStop />}
            onClick={handleStop}
            colorScheme="red"
            size="md"
            aria-label="Stop"
            title="Stop (Esc)"
          />
        </HStack>
      </DraggableButton>

      {/* Instructions hint */}
      <Box
        position="absolute"
        bottom={4}
        right={4}
        bg="blackAlpha.600"
        px={3}
        py={2}
        borderRadius="md"
      >
        <Text color="gray.300" fontSize="sm">
          Space/F1: Capture • Esc: Stop • Drag buttons to move
        </Text>
      </Box>
    </Box>
  );
}

export default SessionScreen;
