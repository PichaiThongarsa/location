import React, { useState, useEffect, useRef } from "react";
import { StatusBar } from "expo-status-bar";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  TextInput,
  Keyboard,
  TouchableWithoutFeedback,
  FlatList,
} from "react-native";
// Import เครื่องมือและ Type ที่จำเป็นจาก Expo
import * as Location from "expo-location";
import { LocationObjectCoords } from "expo-location";
// Import แผนที่และส่วนประกอบ
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";

// Component สำหรับซ่อนคีย์บอร์ดเมื่อกดพื้นที่ว่าง
const DismissKeyboard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
    {children}
  </TouchableWithoutFeedback>
);

// สร้าง Interface เพื่อกำหนดโครงสร้างข้อมูลของสถานที่ที่จะบันทึก
interface SavedLocation {
  id: number;
  latitude: number;
  longitude: number;
  name: string;
  description?: string; // `?` หมายถึงข้อมูลส่วนนี้อาจจะไม่มีก็ได้
}

export default function App() {
  // สร้าง Ref เพื่ออ้างอิงถึง MapView component
  const mapRef = useRef<MapView>(null);

  // --- State Management ---
  // State สำหรับเก็บตำแหน่งปัจจุบัน (ละติจูด, ลองจิจูด)
  const [currentLocation, setCurrentLocation] = useState<LocationObjectCoords | null>(null);
  // State สำหรับเก็บลิสต์ของสถานที่ทั้งหมดที่บันทึกไว้
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  // State สำหรับเก็บค่าจากช่องกรอก "ชื่อสถานที่"
  const [locationName, setLocationName] = useState("");
  // State สำหรับเก็บค่าจากช่องกรอก "คำอธิบาย"
  const [locationDescription, setLocationDescription] = useState("");
  // State สำหรับควบคุมการแสดงผลของหน้าต่างรายการสถานที่
  const [isListVisible, setIsListVisible] = useState(false);

  // ตำแหน่งเริ่มต้นของแผนที่
  const initialRegion = {
    latitude: 17.8035236,
    longitude: 102.7478215,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  };

  /**
   * [1] ฟังก์ชันสำหรับขออนุญาตและเคลื่อนแผนที่ไปยังตำแหน่งปัจจุบันของผู้ใช้
   */
  const goToMyLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("ไม่อนุญาต", "แอปพลิเคชันต้องการสิทธิ์เข้าถึงตำแหน่งของคุณ");
      return;
    }

    const location = await Location.getCurrentPositionAsync({});
    setCurrentLocation(location.coords);
    
    const newRegion = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };

    if (mapRef.current) {
      mapRef.current.animateToRegion(newRegion, 1000);
    }
  };

  /**
   * [2] ฟังก์ชันสำหรับบันทึกสถานที่ปัจจุบันลงใน State
   */
  const handleSaveLocation = () => {
    if (!currentLocation) {
      Alert.alert("เกิดข้อผิดพลาด", "ไม่สามารถดึงตำแหน่งปัจจุบันได้ ลองอีกครั้ง");
      return;
    }
    if (locationName.trim() === "") {
      Alert.alert("ข้อมูลไม่ครบถ้วน", "กรุณากรอกชื่อสถานที่");
      return;
    }

    const newLocation: SavedLocation = {
      id: Date.now(),
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      name: locationName,
      description: locationDescription,
    };

    setSavedLocations((prevLocations) => [...prevLocations, newLocation]);
    
    // เคลียร์ค่าในช่องกรอกและซ่อนคีย์บอร์ด
    setLocationName("");
    setLocationDescription("");
    Keyboard.dismiss();
    Alert.alert("สำเร็จ", "บันทึกสถานที่เรียบร้อยแล้ว!");
  };

  /**
   * [3] ฟังก์ชันที่จะทำงานเมื่อกดเลือกสถานที่จากรายการ
   * @param location - Object ของสถานที่ที่ถูกเลือก
   */
  const onListItemPress = (location: SavedLocation) => {
    const { latitude, longitude } = location;
    const newRegion = {
      latitude,
      longitude,
      latitudeDelta: 0.01, // ซูมเข้าไปใกล้ๆ
      longitudeDelta: 0.01,
    };
    
    // สั่งให้แผนที่เคลื่อนไปยังตำแหน่งที่เลือก
    mapRef.current?.animateToRegion(newRegion, 1000);

    // ซ่อนหน้าต่างรายการ
    setIsListVisible(false);
  };

  // เรียกใช้ goToMyLocation 1 ครั้ง เมื่อแอปเริ่มทำงาน
  useEffect(() => {
    goToMyLocation();
  }, []);

  return (
    <DismissKeyboard>
      <View style={styles.container}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_DEFAULT}
          initialRegion={initialRegion}
          showsUserLocation={true}
          style={styles.map}
        >
          {/* Loop เพื่อแสดง Marker ของทุกสถานที่ที่บันทึกไว้ */}
          {savedLocations.map((loc) => (
            <Marker
              key={loc.id.toString()}
              coordinate={{ latitude: loc.latitude, longitude: loc.longitude }}
              title={loc.name}
              description={loc.description}
              pinColor="red"
            />
          ))}
        </MapView>
        
        {/* ส่วน UI สำหรับกรอกข้อมูล */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="ชื่อสถานที่ (เช่น บ้าน, ที่ทำงาน)"
            value={locationName}
            onChangeText={setLocationName}
          />
          <TextInput
            style={styles.input}
            placeholder="คำอธิบาย (ถ้ามี)"
            value={locationDescription}
            onChangeText={setLocationDescription}
          />
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveLocation}
          >
            <Text style={styles.saveButtonText}>บันทึกสถานที่</Text>
          </TouchableOpacity>
        </View>

        {/* ปุ่มสำหรับกลับไปตำแหน่งปัจจุบัน */}
        <TouchableOpacity style={styles.locationButton} onPress={goToMyLocation}>
          <Text style={styles.buttonText}>📍</Text>
        </TouchableOpacity>

        {/* ปุ่มสำหรับเปิด/ปิด รายการสถานที่ */}
        <TouchableOpacity
          style={styles.listToggleButton}
          onPress={() => setIsListVisible(!isListVisible)}
        >
          <Text style={styles.buttonText}>☰</Text>
        </TouchableOpacity>

        {/* หน้าต่างแสดงรายการ (จะแสดงเมื่อ isListVisible เป็น true) */}
        {isListVisible && (
          <View style={styles.listViewContainer}>
            <Text style={styles.listTitle}>สถานที่ที่บันทึกไว้</Text>
            <FlatList
              data={savedLocations}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.listItem}
                  onPress={() => onListItemPress(item)}
                >
                  <Text style={styles.listItemTitle}>{item.name}</Text>
                  {item.description ? (
                    <Text style={styles.listItemDescription}>
                      {item.description}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              )}
              ListEmptyComponent={() => (
                <Text style={styles.emptyListText}>ยังไม่มีสถานที่ที่บันทึกไว้</Text>
              )}
            />
          </View>
        )}

        <StatusBar style="auto" />
      </View>
    </DismissKeyboard>
  );
}

// --- Stylesheet ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: "100%",
    height: "100%",
  },
  inputContainer: {
    position: "absolute",
    top: 60,
    width: "90%",
    alignSelf: "center",
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  input: {
    height: 40,
    borderColor: "gray",
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 10,
    paddingHorizontal: 10,
  },
  saveButton: {
    backgroundColor: "#007BFF",
    padding: 12,
    borderRadius: 5,
    alignItems: "center",
  },
  saveButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
  locationButton: {
    position: 'absolute',
    bottom: 40,
    right: 20,
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 50,
    elevation: 5,
  },
  buttonText: {
    fontSize: 20,
  },
  listToggleButton: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 50,
    elevation: 5,
  },
  listViewContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '45%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  listTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  listItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  listItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  listItemDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  emptyListText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#888',
  },
});