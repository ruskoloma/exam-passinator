import React, { useState, useEffect } from 'react';
import { Box, Text } from '@chakra-ui/react';

/**
 * Overlay component to display AI response on video
 */
function ResponseOverlay({
  response,
  totalTokens = 0,
  area = { x: 10, y: 10, width: 50, height: 30 },
  fontSize = 24,
  textColor = '#ffffff',
  bgColor = 'rgba(0, 0, 0, 0.8)',
  timeout = 0, // 0 means stay until next response
  onTimeout
}) {
  const [isVisible, setIsVisible] = useState(true);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    setIsFading(false);

    if (timeout > 0 && response) {
      const fadeTimer = setTimeout(() => {
        setIsFading(true);
      }, (timeout - 0.3) * 1000);

      const hideTimer = setTimeout(() => {
        setIsVisible(false);
        onTimeout?.();
      }, timeout * 1000);

      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(hideTimer);
      };
    }
  }, [response, timeout, onTimeout]);

  if (!response || !isVisible) {
    return null;
  }

  return (
    <Box
      position="absolute"
      left={`${area.x}%`}
      top={`${area.y}%`}
      width={`${area.width}%`}
      maxHeight={`${area.height}%`}
      bg={bgColor}
      borderRadius="lg"
      p={4}
      overflow="auto"
      boxShadow="xl"
      opacity={isFading ? 0 : 1}
      transition="opacity 0.3s ease-in-out"
      zIndex={100}
      css={{
        '&::-webkit-scrollbar': {
          width: '6px',
        },
        '&::-webkit-scrollbar-track': {
          background: 'transparent',
        },
        '&::-webkit-scrollbar-thumb': {
          background: 'rgba(255, 255, 255, 0.3)',
          borderRadius: '3px',
        },
      }}
    >
      <Text
        fontSize={`${fontSize}px`}
        color={textColor}
        whiteSpace="pre-wrap"
        lineHeight="1.5"
      >
        {response}
        {totalTokens > 0 && (
          <Text as="span" color="red.400" fontSize={`${Math.max(fontSize - 4, 12)}px`} ml={2}>
            ({totalTokens} tokens)
          </Text>
        )}
      </Text>
    </Box>
  );
}

export default ResponseOverlay;
