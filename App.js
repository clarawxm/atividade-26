import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  TouchableOpacity, 
  View, 
  SafeAreaView, 
  Image, 
  ScrollView, 
  Dimensions,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Modal
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

const { width } = Dimensions.get('window');

const applyFilterStyle = (filterName) => {
  switch(filterName) {
    case 'Ghibli': return styles.ghibliFilter;
    case 'Pixelart': return styles.pixelartFilter;
    case 'Bobbie Goods': return styles.bobbieFilter;
    case 'Cyberpunk': return styles.cyberpunkFilter;
    case 'Pistache': return styles.pistacheFilter;
    case 'Vintage': return styles.vintageFilter;
    case 'Preto e Branco': return styles.bwFilter;
    default: return {};
  }
};

export default function App() {
  const [photo, setPhoto] = useState(null);
  const [filter, setFilter] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processedImage, setProcessedImage] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const scrollRef = useRef(null);
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const filters = ['Ghibli', 'Pixelart', 'Bobbie Goods', 'Cyberpunk', 'Pistache', 'Vintage', 'Preto e Branco'];

  const animateSelection = () => {
    Animated.sequence([
      Animated.timing(bounceAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.ease,
        useNativeDriver: true
      }),
      Animated.timing(bounceAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.ease,
        useNativeDriver: true
      })
    ]).start();
  };

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true
      })
    ).start();
  }, []);

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  const animatedStyle = {
    transform: [{ scale: bounceAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.1]
    }) }]
  };

  function openAlbum() {
    const options = { mediaType: 'photo', quality: 1, selectionLimit: 1 };
    launchImageLibrary(options, (response) => {
      if (response?.assets?.length > 0) {
        setPhoto(response.assets[0]);
        setProcessedImage(null);
        setFilter(null);
      }
    });
  }

  async function openCamera() {
    const options = { mediaType: 'photo', quality: 1, selectionLimit: 1 };
    const response = await launchCamera(options);
    if (response?.assets?.length > 0) {
      setPhoto(response.assets[0]);
      setProcessedImage(null);
      setFilter(null);
    }
  }

  function applyFilter(selectedFilter) {
    setFilter(selectedFilter);
    animateSelection();
  }

  async function sendToAPI() {
    if (!photo || !filter) {
      Alert.alert('Atenção', 'Selecione uma imagem e um filtro primeiro.');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('imagem', {
      uri: photo.uri,
      type: 'image/jpeg',
      name: 'image.jpg'
    });
    formData.append('tema', filter);

    try {
      const response = await fetch('https://api-mural.onrender.com', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.novaImagemUrl) {
        setProcessedImage(data.novaImagemUrl);
        setModalVisible(true);
      } else {
        Alert.alert('Erro', data?.mensagem || 'Falha ao processar a imagem.');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível conectar ao servidor.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function scrollLeft() {
    scrollRef.current?.scrollTo({ x: 0, animated: true });
  }

  function scrollRight() {
    scrollRef.current?.scrollToEnd({ animated: true });
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Animated.View style={[styles.floatingShape, { left: 20, transform: [{ rotate: rotateInterpolate }] }]} />
        <Text style={styles.title}>Filtros Divertidos</Text>
        <Animated.View style={[styles.floatingShape, { right: 20, transform: [{ rotate: rotateInterpolate }] }]} />
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity style={[styles.button, styles.albumButton]} onPress={openAlbum}>
          <Text style={styles.buttonText}>Abrir Álbum</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.cameraButton]} onPress={openCamera}>
          <Text style={styles.buttonText}>Abrir Câmera</Text>
        </TouchableOpacity>
      </View>

      {photo && (
        <>
          <View style={styles.imageContainer}>
            <View style={[styles.imageWrapper, applyFilterStyle(filter)]}>
              <Image 
                source={{ uri: photo.uri }} 
                style={[styles.image, { height: width * 0.6 }]} 
                resizeMode="contain" 
              />
            </View>
          </View>

          <Text style={styles.filterLabel}>Selecione um filtro:</Text>
          <View style={styles.filterContainer}>
            <TouchableOpacity style={styles.arrowButton} onPress={scrollLeft}>
              <Text style={styles.arrowText}>◀</Text>
            </TouchableOpacity>
            <ScrollView 
              horizontal 
              ref={scrollRef} 
              style={styles.filters} 
              contentContainerStyle={styles.filtersContent}
              showsHorizontalScrollIndicator={false}
            >
              {filters.map((f) => (
                <Animated.View 
                  key={f} 
                  style={[
                    f === 'Bobbie Goods' ? styles.bobbieFilterButton : styles.filterButton,
                    filter === f && styles.filterSelected,
                    filter === f && animatedStyle
                  ]}
                >
                  <TouchableOpacity onPress={() => applyFilter(f)}>
                    <Text style={[
                      styles.filterText,
                      f === 'Bobbie Goods' && styles.bobbieFilterText
                    ]}>{f}</Text>
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.arrowButton} onPress={scrollRight}>
              <Text style={styles.arrowText}>▶</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={[styles.sendButton, loading && styles.disabledButton]} 
            onPress={sendToAPI}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.sendButtonText}>Processar com IA!</Text>}
          </TouchableOpacity>
        </>
      )}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Imagem Processada!</Text>
            {processedImage && (
              <Image 
                source={{ uri: processedImage }} 
                style={[styles.modalImage, { height: width * 0.6 }]} 
                resizeMode="contain" 
              />
            )}
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.modalCloseButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Fechar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.modalShareButton]}>
                <Text style={styles.modalButtonText}>Compartilhar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Processado pela IA Mural</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', backgroundColor: '#FFFAF0', paddingHorizontal: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20, marginBottom: 20, width: '100%' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#FF6B8B', textAlign: 'center' },
  floatingShape: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFD700', position: 'absolute', top: -15 },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: 15, marginBottom: 24 },
  button: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 25, minWidth: '40%', alignItems: 'center' },
  albumButton: { backgroundColor: '#A0E7E5' },
  cameraButton: { backgroundColor: '#FFAEBC' },
  buttonText: { color: '#333', fontSize: 14, fontWeight: 'bold' },
  imageContainer: { position: 'relative', width: '95%', marginBottom: 16 },
  imageWrapper: { borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: '#FFD700' },
  image: { width: '100%' },
  ghibliFilter: { borderColor: '#8AC6D1', opacity: 0.9 },
  pixelartFilter: { borderColor: '#FF9A8B' },
  bobbieFilter: { borderColor: '#FF6B8B', borderWidth: 3, borderStyle: 'dotted' },
  cyberpunkFilter: { borderColor: '#9F5F80' },
  pistacheFilter: { borderColor: '#C5E17A' },
  vintageFilter: { borderColor: '#A56F57' },
  bwFilter: { borderColor: '#666' },
  filterLabel: { fontSize: 16, fontWeight: 'bold', color: '#5F4B8B', marginBottom: 10, alignSelf: 'flex-start', marginLeft: 10 },
  filterContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, width: '100%', justifyContent: 'center' },
  filters: { flexGrow: 0, maxWidth: width * 0.7 },
  filtersContent: { alignItems: 'center', paddingHorizontal: 4 },
  filterButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, borderWidth: 2, marginHorizontal: 4, minWidth: 100, alignItems: 'center', backgroundColor: '#F8F8F8', borderColor: '#D4AF37' },
  bobbieFilterButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, borderWidth: 2, marginHorizontal: 4, minWidth: 100, alignItems: 'center', backgroundColor: '#FFD700', borderColor: '#FF6B8B', borderStyle: 'dotted' },
  filterSelected: { backgroundColor: '#B4F8C8', borderColor: '#5F4B8B' },
  filterText: { color: '#333', fontSize: 12, fontWeight: 'bold' },
  bobbieFilterText: { color: '#FF6B8B', fontWeight: 'bold' },
  arrowButton: { backgroundColor: '#E6E6FA', padding: 8, borderRadius: 20, borderWidth: 1, borderColor: '#B0C4DE', marginHorizontal: 6 },
  arrowText: { color: '#333', fontSize: 18, fontWeight: 'bold' },
  sendButton: { marginTop: 8, backgroundColor: '#FF6B8B', paddingVertical: 15, paddingHorizontal: 25, borderRadius: 30, minWidth: '70%', alignItems: 'center' },
  sendButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  disabledButton: { opacity: 0.6 },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.7)' },
  modalContent: { backgroundColor: 'white', borderRadius: 20, padding: 20, alignItems: 'center', width: '90%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, color: '#5F4B8B' },
  modalImage: { width: '100%', borderRadius: 12, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
  modalButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10, minWidth: '45%', alignItems: 'center' },
  modalCloseButton: { backgroundColor: '#FF6B8B' },
  modalShareButton: { backgroundColor: '#5F4B8B' },
  modalButtonText: { color: 'white', fontWeight: 'bold' },
  footer: { marginTop: 20, marginBottom: 10 },
  footerText: { color: '#888', fontSize: 12, fontStyle: 'italic' },
});
