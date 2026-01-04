import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Box } from '@chakra-ui/react';

/**
 * Webcam preview component with optional area selection
 */
function WebcamPreview({ 
  stream, 
  onAreaSelect, 
  selectedArea, 
  allowSelection = false,
  width = '100%',
  height = 'auto',
  showSelection = true
}) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState(null);
  const [currentSelection, setCurrentSelection] = useState(null);
  const [videoDimensions, setVideoDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setVideoDimensions({
        width: videoRef.current.videoWidth,
        height: videoRef.current.videoHeight
      });
    }
  };

  const getRelativePosition = useCallback((e) => {
    if (!containerRef.current) return null;
    
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) };
  }, []);

  const handleMouseDown = useCallback((e) => {
    if (!allowSelection) return;
    
    const pos = getRelativePosition(e);
    if (pos) {
      setIsSelecting(true);
      setSelectionStart(pos);
      setCurrentSelection({ x: pos.x, y: pos.y, width: 0, height: 0 });
    }
  }, [allowSelection, getRelativePosition]);

  const handleMouseMove = useCallback((e) => {
    if (!isSelecting || !selectionStart) return;
    
    const pos = getRelativePosition(e);
    if (pos) {
      const x = Math.min(selectionStart.x, pos.x);
      const y = Math.min(selectionStart.y, pos.y);
      const width = Math.abs(pos.x - selectionStart.x);
      const height = Math.abs(pos.y - selectionStart.y);
      
      setCurrentSelection({ x, y, width, height });
    }
  }, [isSelecting, selectionStart, getRelativePosition]);

  const handleMouseUp = useCallback(() => {
    if (isSelecting && currentSelection && currentSelection.width > 2 && currentSelection.height > 2) {
      onAreaSelect?.(currentSelection);
    }
    setIsSelecting(false);
    setSelectionStart(null);
  }, [isSelecting, currentSelection, onAreaSelect]);

  useEffect(() => {
    if (isSelecting) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isSelecting, handleMouseMove, handleMouseUp]);

  const displayArea = isSelecting ? currentSelection : (showSelection ? selectedArea : null);

  return (
    <Box
      ref={containerRef}
      position="relative"
      width={width}
      height={height}
      bg="black"
      borderRadius="md"
      overflow="hidden"
      cursor={allowSelection ? 'crosshair' : 'default'}
      onMouseDown={handleMouseDown}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        onLoadedMetadata={handleLoadedMetadata}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover'
        }}
      />
      
      {displayArea && displayArea.width > 0 && displayArea.height > 0 && (
        <Box
          position="absolute"
          left={`${displayArea.x}%`}
          top={`${displayArea.y}%`}
          width={`${displayArea.width}%`}
          height={`${displayArea.height}%`}
          border="2px dashed"
          borderColor="brand.400"
          bg="rgba(59, 159, 198, 0.2)"
          pointerEvents="none"
          borderRadius="sm"
        />
      )}
    </Box>
  );
}

export default WebcamPreview;
