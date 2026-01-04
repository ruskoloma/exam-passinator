import React, { useState, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Card,
  CardBody,
  Image,
  SimpleGrid,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  useDisclosure,
  useToast,
  Badge,
  IconButton,
  Alert,
  AlertIcon,
  Spinner
} from '@chakra-ui/react';
import { FaArrowLeft, FaTrash, FaExpand, FaCopy } from 'react-icons/fa';
import { getHistoryEntries, clearHistory, deleteHistoryEntry } from '../services/historyDB';

function HistoryScreen({ onBack }) {
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onClose: onDeleteClose } = useDisclosure();
  const toast = useToast();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const data = await getHistoryEntries(100);
      setEntries(data);
    } catch (error) {
      toast({
        title: 'Error Loading History',
        description: 'Failed to load history entries.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewEntry = (entry) => {
    setSelectedEntry(entry);
    onOpen();
  };

  const handleDeleteEntry = async (id) => {
    try {
      await deleteHistoryEntry(id);
      setEntries(entries.filter(e => e.id !== id));
      toast({
        title: 'Entry Deleted',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: 'Delete Failed',
        description: 'Could not delete the entry.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearHistory();
      setEntries([]);
      onDeleteClose();
      toast({
        title: 'History Cleared',
        description: 'All history entries have been deleted.',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: 'Clear Failed',
        description: 'Could not clear history.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleCopyResponse = (text) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied to Clipboard',
      status: 'success',
      duration: 2000,
      isClosable: true,
    });
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <Box p={6} maxH="100vh" overflowY="auto">
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between" align="center">
          <HStack>
            <Button
              leftIcon={<FaArrowLeft />}
              variant="ghost"
              onClick={onBack}
            >
              Back
            </Button>
            <Heading size="lg" color="brand.400">History</Heading>
            <Badge colorScheme="blue" fontSize="md" px={2}>
              {entries.length} entries
            </Badge>
          </HStack>
          
          {entries.length > 0 && (
            <Button
              leftIcon={<FaTrash />}
              colorScheme="red"
              variant="outline"
              onClick={onDeleteOpen}
            >
              Clear All
            </Button>
          )}
        </HStack>

        {/* Loading State */}
        {isLoading && (
          <Box textAlign="center" py={10}>
            <Spinner size="xl" color="brand.400" />
            <Text mt={4} color="gray.400">Loading history...</Text>
          </Box>
        )}

        {/* Empty State */}
        {!isLoading && entries.length === 0 && (
          <Alert status="info" borderRadius="md">
            <AlertIcon />
            No history entries yet. Start a session and capture some screenshots!
          </Alert>
        )}

        {/* History Grid */}
        {!isLoading && entries.length > 0 && (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3, xl: 4 }} spacing={4}>
            {entries.map((entry) => (
              <Card 
                key={entry.id} 
                bg="gray.800" 
                cursor="pointer"
                _hover={{ bg: 'gray.700', transform: 'scale(1.02)' }}
                transition="all 0.2s"
                onClick={() => handleViewEntry(entry)}
              >
                <CardBody p={3}>
                  <VStack spacing={3} align="stretch">
                    <Box
                      borderRadius="md"
                      overflow="hidden"
                      bg="black"
                      h="120px"
                    >
                      <Image
                        src={`data:image/jpeg;base64,${entry.screenshot}`}
                        alt="Screenshot"
                        objectFit="cover"
                        w="100%"
                        h="100%"
                      />
                    </Box>
                    
                    <Text 
                      fontSize="sm" 
                      noOfLines={3}
                      color="gray.300"
                    >
                      {entry.response}
                    </Text>
                    
                    <HStack justify="space-between" align="center">
                      <Text fontSize="xs" color="gray.500">
                        {formatDate(entry.timestamp)}
                      </Text>
                      <HStack>
                        <IconButton
                          size="xs"
                          icon={<FaCopy />}
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyResponse(entry.response);
                          }}
                          aria-label="Copy response"
                        />
                        <IconButton
                          size="xs"
                          icon={<FaTrash />}
                          variant="ghost"
                          colorScheme="red"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEntry(entry.id);
                          }}
                          aria-label="Delete entry"
                        />
                      </HStack>
                    </HStack>
                  </VStack>
                </CardBody>
              </Card>
            ))}
          </SimpleGrid>
        )}
      </VStack>

      {/* View Entry Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="4xl">
        <ModalOverlay />
        <ModalContent bg="gray.800">
          <ModalHeader color="brand.400">
            {selectedEntry && formatDate(selectedEntry.timestamp)}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {selectedEntry && (
              <VStack spacing={4} align="stretch">
                <Box borderRadius="md" overflow="hidden" bg="black">
                  <Image
                    src={`data:image/jpeg;base64,${selectedEntry.screenshot}`}
                    alt="Screenshot"
                    w="100%"
                    maxH="400px"
                    objectFit="contain"
                  />
                </Box>
                
                <Box>
                  <Text fontWeight="bold" mb={2} color="gray.400">Prompt:</Text>
                  <Text fontSize="sm" color="gray.300" bg="gray.700" p={3} borderRadius="md">
                    {selectedEntry.prompt}
                  </Text>
                </Box>
                
                <Box>
                  <HStack justify="space-between" mb={2}>
                    <Text fontWeight="bold" color="gray.400">Response:</Text>
                    <Button
                      size="sm"
                      leftIcon={<FaCopy />}
                      variant="ghost"
                      onClick={() => handleCopyResponse(selectedEntry.response)}
                    >
                      Copy
                    </Button>
                  </HStack>
                  <Text 
                    fontSize="md" 
                    color="white" 
                    bg="gray.700" 
                    p={4} 
                    borderRadius="md"
                    whiteSpace="pre-wrap"
                  >
                    {selectedEntry.response}
                  </Text>
                </Box>
              </VStack>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={onClose}>Close</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Confirm Clear Modal */}
      <Modal isOpen={isDeleteOpen} onClose={onDeleteClose}>
        <ModalOverlay />
        <ModalContent bg="gray.800">
          <ModalHeader color="red.400">Clear All History?</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text>
              This will permanently delete all {entries.length} history entries. 
              This action cannot be undone.
            </Text>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onDeleteClose}>
              Cancel
            </Button>
            <Button colorScheme="red" onClick={handleClearHistory}>
              Delete All
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}

export default HistoryScreen;
