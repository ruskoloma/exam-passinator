import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Input,
  Textarea,
  Select,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  FormControl,
  FormLabel,
  FormHelperText,
  Card,
  CardBody,
  CardHeader,
  SimpleGrid,
  InputGroup,
  InputRightElement,
  IconButton,
  useToast,
  Badge,
  Divider,
  Tooltip,
  Switch
} from '@chakra-ui/react';
import { FaPlay, FaHistory, FaSave, FaEye, FaEyeSlash, FaCheck, FaTimes } from 'react-icons/fa';
import WebcamPreview from '../components/WebcamPreview';
import { getVideoDevices, getVideoStream, stopVideoStream } from '../utils/webcamUtils';
import { saveSettings, getSettings } from '../services/settingsStore';
import { testApiKey } from '../services/openaiService';

function ConfigScreen({ settings, onSettingsChange, onStartSession, onOpenHistory }) {
  const [cameras, setCameras] = useState([]);
  const [currentStream, setCurrentStream] = useState(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState(null); // 'valid', 'invalid', null
  const toast = useToast();

  // Load cameras on mount
  useEffect(() => {
    loadCameras();
    
    // Load saved settings
    const saved = getSettings();
    if (saved) {
      onSettingsChange(saved);
    }

    return () => {
      if (currentStream) {
        stopVideoStream(currentStream);
      }
    };
  }, []);

  // Update stream when camera changes
  useEffect(() => {
    if (settings.selectedCamera) {
      updateStream(settings.selectedCamera);
    }
  }, [settings.selectedCamera]);

  const loadCameras = async () => {
    const devices = await getVideoDevices();
    setCameras(devices);
    
    if (devices.length > 0 && !settings.selectedCamera) {
      onSettingsChange({ selectedCamera: devices[0].deviceId });
    }
  };

  const updateStream = async (deviceId) => {
    if (currentStream) {
      stopVideoStream(currentStream);
    }
    
    try {
      const stream = await getVideoStream(deviceId);
      setCurrentStream(stream);
    } catch (error) {
      toast({
        title: 'Camera Error',
        description: 'Failed to access camera. Please check permissions.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  // Selection mode: 'response' or 'trigger'
  const [selectionMode, setSelectionMode] = useState('response');

  const handleAreaSelect = (area) => {
    if (selectionMode === 'trigger') {
      onSettingsChange({ triggerZone: area });
      toast({
        title: 'Trigger Zone Selected',
        description: 'Cursor detection zone updated.',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } else {
      onSettingsChange({ responseArea: area });
      toast({
        title: 'Response Area Selected',
        description: 'Response display area updated.',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    }
  };

  const handleSave = () => {
    saveSettings(settings);
    toast({
      title: 'Settings Saved',
      description: 'Your configuration has been saved.',
      status: 'success',
      duration: 2000,
      isClosable: true,
    });
  };

  const handleTestApiKey = async () => {
    if (!settings.apiKey) {
      toast({
        title: 'No API Key',
        description: 'Please enter an API key first.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsTestingKey(true);
    setKeyStatus(null);
    
    const isValid = await testApiKey(settings.apiKey);
    setKeyStatus(isValid ? 'valid' : 'invalid');
    setIsTestingKey(false);

    toast({
      title: isValid ? 'API Key Valid' : 'API Key Invalid',
      description: isValid 
        ? 'Your OpenAI API key is working correctly.' 
        : 'Could not validate API key. Please check and try again.',
      status: isValid ? 'success' : 'error',
      duration: 3000,
      isClosable: true,
    });
  };

  const handleStartSession = () => {
    if (!settings.apiKey) {
      toast({
        title: 'API Key Required',
        description: 'Please enter your OpenAI API key before starting a session.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!settings.selectedCamera) {
      toast({
        title: 'Camera Required',
        description: 'Please select a camera before starting a session.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    // Stop preview stream before starting session
    if (currentStream) {
      stopVideoStream(currentStream);
      setCurrentStream(null);
    }

    saveSettings(settings);
    onStartSession();
  };

  return (
    <Box p={6} maxH="100vh" overflowY="auto">
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between" align="center">
          <VStack align="start" spacing={1}>
            <Heading size="lg" color="brand.400">Exam Passinator</Heading>
            <Text color="gray.400">Configure your AI-powered screen analysis</Text>
          </VStack>
          <HStack>
            <Button
              leftIcon={<FaHistory />}
              variant="outline"
              colorScheme="brand"
              onClick={onOpenHistory}
            >
              History
            </Button>
            <Button
              leftIcon={<FaSave />}
              variant="outline"
              colorScheme="green"
              onClick={handleSave}
            >
              Save
            </Button>
            <Button
              leftIcon={<FaPlay />}
              colorScheme="green"
              size="lg"
              onClick={handleStartSession}
            >
              Start Session
            </Button>
          </HStack>
        </HStack>

        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
          {/* Left Column - Camera Preview */}
          <Card bg="gray.800">
            <CardHeader>
              <Heading size="md">Camera Preview</Heading>
              <Text fontSize="sm" color="gray.400">
                Drag to select response display area
              </Text>
            </CardHeader>
            <CardBody>
              <VStack spacing={4}>
                <FormControl>
                  <FormLabel>Select Camera</FormLabel>
                  <Select
                    value={settings.selectedCamera}
                    onChange={(e) => onSettingsChange({ selectedCamera: e.target.value })}
                    bg="gray.700"
                  >
                    {cameras.map((camera) => (
                      <option key={camera.deviceId} value={camera.deviceId}>
                        {camera.label || `Camera ${cameras.indexOf(camera) + 1}`}
                      </option>
                    ))}
                  </Select>
                </FormControl>

                {/* Selection Mode Buttons */}
                <HStack w="100%">
                  <Button
                    flex={1}
                    size="sm"
                    colorScheme={selectionMode === 'response' ? 'blue' : 'gray'}
                    variant={selectionMode === 'response' ? 'solid' : 'outline'}
                    onClick={() => setSelectionMode('response')}
                  >
                    Select Response Area
                  </Button>
                  <Button
                    flex={1}
                    size="sm"
                    colorScheme={selectionMode === 'trigger' ? 'orange' : 'gray'}
                    variant={selectionMode === 'trigger' ? 'solid' : 'outline'}
                    onClick={() => setSelectionMode('trigger')}
                  >
                    Select Trigger Zone
                  </Button>
                </HStack>

                <Box w="100%" aspectRatio="16/9" borderRadius="md" overflow="hidden" position="relative">
                  <WebcamPreview
                    stream={currentStream}
                    selectedArea={selectionMode === 'response' ? settings.responseArea : settings.triggerZone}
                    onAreaSelect={handleAreaSelect}
                    allowSelection={true}
                    width="100%"
                    height="100%"
                  />
                  {/* Show trigger zone overlay when in response mode */}
                  {selectionMode === 'response' && settings.triggerZone && settings.triggerZoneEnabled && (
                    <Box
                      position="absolute"
                      left={`${settings.triggerZone.x}%`}
                      top={`${settings.triggerZone.y}%`}
                      width={`${settings.triggerZone.width}%`}
                      height={`${settings.triggerZone.height}%`}
                      border="2px solid"
                      borderColor="orange.400"
                      bg="rgba(255, 165, 0, 0.2)"
                      pointerEvents="none"
                      borderRadius="sm"
                    />
                  )}
                </Box>

                <HStack w="100%" spacing={2}>
                  {settings.responseArea && (
                    <Badge colorScheme="blue" p={2} borderRadius="md" flex={1} textAlign="center">
                      Response: {Math.round(settings.responseArea.x)}%, {Math.round(settings.responseArea.y)}%
                    </Badge>
                  )}
                  {settings.triggerZone && settings.triggerZoneEnabled && (
                    <Badge colorScheme="orange" p={2} borderRadius="md" flex={1} textAlign="center">
                      Trigger: {Math.round(settings.triggerZone.x)}%, {Math.round(settings.triggerZone.y)}%
                    </Badge>
                  )}
                </HStack>
              </VStack>
            </CardBody>
          </Card>

          {/* Right Column - Settings */}
          <VStack spacing={4}>
            {/* AI Settings */}
            <Card bg="gray.800" w="100%">
              <CardHeader>
                <Heading size="md">AI Configuration</Heading>
              </CardHeader>
              <CardBody>
                <VStack spacing={4}>
                  <FormControl>
                    <FormLabel>AI Provider</FormLabel>
                    <Select value="openai" isDisabled bg="gray.700">
                      <option value="openai">OpenAI</option>
                    </Select>
                    <FormHelperText>More providers coming soon</FormHelperText>
                  </FormControl>

                  <FormControl>
                    <FormLabel>Model</FormLabel>
                    <Select
                      value={settings.model}
                      onChange={(e) => onSettingsChange({ model: e.target.value })}
                      bg="gray.700"
                    >
                      <option value="gpt-4o">GPT-4o (Recommended)</option>
                      <option value="gpt-4o-mini">GPT-4o Mini</option>
                      <option value="gpt-5.2">GPT-5.2</option>
                    </Select>
                  </FormControl>

                  <FormControl>
                    <FormLabel>API Key</FormLabel>
                    <InputGroup>
                      <Input
                        type={showApiKey ? 'text' : 'password'}
                        value={settings.apiKey}
                        onChange={(e) => {
                          onSettingsChange({ apiKey: e.target.value });
                          setKeyStatus(null);
                        }}
                        placeholder="sk-..."
                        bg="gray.700"
                        pr="4.5rem"
                      />
                      <InputRightElement width="4.5rem">
                        <HStack spacing={1}>
                          <IconButton
                            size="sm"
                            variant="ghost"
                            onClick={() => setShowApiKey(!showApiKey)}
                            icon={showApiKey ? <FaEyeSlash /> : <FaEye />}
                            aria-label={showApiKey ? 'Hide' : 'Show'}
                          />
                          {keyStatus === 'valid' && <FaCheck color="green" />}
                          {keyStatus === 'invalid' && <FaTimes color="red" />}
                        </HStack>
                      </InputRightElement>
                    </InputGroup>
                    <Button
                      size="sm"
                      mt={2}
                      variant="outline"
                      isLoading={isTestingKey}
                      onClick={handleTestApiKey}
                    >
                      Test API Key
                    </Button>
                  </FormControl>

                  <FormControl>
                    <FormLabel>Custom Prompt</FormLabel>
                    <Textarea
                      value={settings.prompt}
                      onChange={(e) => onSettingsChange({ prompt: e.target.value })}
                      placeholder="Enter your custom prompt..."
                      bg="gray.700"
                      rows={4}
                    />
                    <FormHelperText>
                      This prompt will be sent with each screenshot
                    </FormHelperText>
                  </FormControl>
                </VStack>
              </CardBody>
            </Card>

            {/* Display Settings */}
            <Card bg="gray.800" w="100%">
              <CardHeader>
                <Heading size="md">Display Settings</Heading>
              </CardHeader>
              <CardBody>
                <VStack spacing={4}>
                  <FormControl>
                    <FormLabel>Font Size: {settings.fontSize}px</FormLabel>
                    <Slider
                      value={settings.fontSize}
                      onChange={(val) => onSettingsChange({ fontSize: val })}
                      min={12}
                      max={48}
                      step={2}
                    >
                      <SliderTrack bg="gray.600">
                        <SliderFilledTrack bg="brand.400" />
                      </SliderTrack>
                      <SliderThumb boxSize={6} />
                    </Slider>
                  </FormControl>

                  <SimpleGrid columns={2} spacing={4} w="100%">
                    <FormControl>
                      <FormLabel>Text Color</FormLabel>
                      <Input
                        type="color"
                        value={settings.textColor}
                        onChange={(e) => onSettingsChange({ textColor: e.target.value })}
                        h="40px"
                        p={1}
                        bg="gray.700"
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel>Background Color</FormLabel>
                      <Input
                        type="color"
                        value={settings.bgColor?.replace(/rgba?\([^)]+\)/, '#000000') || '#000000'}
                        onChange={(e) => onSettingsChange({ bgColor: `${e.target.value}cc` })}
                        h="40px"
                        p={1}
                        bg="gray.700"
                      />
                    </FormControl>
                  </SimpleGrid>

                  <FormControl>
                    <FormLabel>
                      Response Timeout: {settings.displayTimeout === 0 ? 'Never' : `${settings.displayTimeout}s`}
                    </FormLabel>
                    <Slider
                      value={settings.displayTimeout}
                      onChange={(val) => onSettingsChange({ displayTimeout: val })}
                      min={0}
                      max={60}
                      step={5}
                    >
                      <SliderTrack bg="gray.600">
                        <SliderFilledTrack bg="brand.400" />
                      </SliderTrack>
                      <SliderThumb boxSize={6} />
                    </Slider>
                    <FormHelperText>
                      0 = Stay until next response
                    </FormHelperText>
                  </FormControl>
                </VStack>
              </CardBody>
            </Card>

            {/* Trigger Zone Settings */}
            <Card bg="gray.800" w="100%">
              <CardHeader>
                <HStack justify="space-between">
                  <Heading size="md">Trigger Zone (Auto-Capture)</Heading>
                  <Switch
                    colorScheme="orange"
                    isChecked={settings.triggerZoneEnabled}
                    onChange={(e) => onSettingsChange({ triggerZoneEnabled: e.target.checked })}
                  />
                </HStack>
              </CardHeader>
              {settings.triggerZoneEnabled && (
                <CardBody>
                  <VStack spacing={4}>
                    <Text fontSize="sm" color="gray.400">
                      Select a small area on the video that should be a solid color. 
                      When something (like a cursor) enters this area, capture will trigger automatically.
                    </Text>

                    <FormControl>
                      <FormLabel>Sensitivity: {settings.triggerSensitivity}</FormLabel>
                      <Slider
                        value={settings.triggerSensitivity}
                        onChange={(val) => onSettingsChange({ triggerSensitivity: val })}
                        min={5}
                        max={100}
                        step={5}
                      >
                        <SliderTrack bg="gray.600">
                          <SliderFilledTrack bg="orange.400" />
                        </SliderTrack>
                        <SliderThumb boxSize={6} />
                      </Slider>
                      <FormHelperText>
                        Lower = more sensitive to small changes
                      </FormHelperText>
                    </FormControl>

                    <FormControl>
                      <FormLabel>Trigger Delay: {settings.triggerDelay}s</FormLabel>
                      <Slider
                        value={settings.triggerDelay}
                        onChange={(val) => onSettingsChange({ triggerDelay: val })}
                        min={0.5}
                        max={5}
                        step={0.5}
                      >
                        <SliderTrack bg="gray.600">
                          <SliderFilledTrack bg="orange.400" />
                        </SliderTrack>
                        <SliderThumb boxSize={6} />
                      </Slider>
                      <FormHelperText>
                        How long to wait with change detected before triggering
                      </FormHelperText>
                    </FormControl>
                  </VStack>
                </CardBody>
              )}
            </Card>
          </VStack>
        </SimpleGrid>
      </VStack>
    </Box>
  );
}

export default ConfigScreen;
