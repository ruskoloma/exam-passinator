import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Button, Box } from '@chakra-ui/react';

/**
 * A button that can be dragged around the screen
 */
function DraggableButton({ 
  children, 
  onClick, 
  initialPosition = { x: 20, y: 20 },
  colorScheme = 'blue',
  size = 'lg',
  ...props 
}) {
  const buttonRef = useRef(null);
  const [position, setPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hasMoved, setHasMoved] = useState(false);

  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return; // Only left click
    
    setIsDragging(true);
    setHasMoved(false);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
    
    e.preventDefault();
  }, [position]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    
    // Check if actually moved (to distinguish from click)
    if (Math.abs(newX - position.x) > 5 || Math.abs(newY - position.y) > 5) {
      setHasMoved(true);
    }
    
    // Keep within viewport bounds
    const maxX = window.innerWidth - (buttonRef.current?.offsetWidth || 100);
    const maxY = window.innerHeight - (buttonRef.current?.offsetHeight || 50);
    
    setPosition({
      x: Math.max(0, Math.min(maxX, newX)),
      y: Math.max(0, Math.min(maxY, newY))
    });
  }, [isDragging, dragStart, position]);

  const handleMouseUp = useCallback((e) => {
    if (isDragging && !hasMoved) {
      onClick?.(e);
    }
    setIsDragging(false);
  }, [isDragging, hasMoved, onClick]);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <Box
      ref={buttonRef}
      position="fixed"
      left={`${position.x}px`}
      top={`${position.y}px`}
      zIndex={1000}
      cursor={isDragging ? 'grabbing' : 'grab'}
      userSelect="none"
      onMouseDown={handleMouseDown}
    >
      {children}
    </Box>
  );
}

export default DraggableButton;
