import { useState, useCallback } from "react";
import GoCeylon from "./components/GoCeylon";
import MapErrorBoundary from "./components/map/MapErrorBoundary";

export default function App() {
  const [includeReturn, setIncludeReturn] = useState(false);
  const [tripStops, setTripStops] = useState([]);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(true);
  const [selectedProvince, setSelectedProvince] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [cameraFocus, setCameraFocus] = useState(null);

  const handleProvinceSelect = useCallback((province) => {
    const cleanProvince = province ? String(province).replace(/ Province$/i, '').trim() : null;
    setSelectedProvince(cleanProvince);
    setSelectedDistrict(null);
    if (cleanProvince) {
      setIsPanelCollapsed(false);
      setCameraFocus({ type: 'province', name: cleanProvince, triggerId: Date.now() });
    } else {
      setCameraFocus({ type: 'globe', name: 'globe', triggerId: Date.now() });
    }
  }, []);

  const handleDistrictSelect = useCallback((district) => {
    const cleanDistrict = district ? String(district).replace(/ District$/i, '').trim() : null;
    setSelectedDistrict(cleanDistrict);
    if (cleanDistrict) {
      setIsPanelCollapsed(false);
      setCameraFocus({ type: 'district', name: cleanDistrict, triggerId: Date.now() });
    }
  }, []);

  const handleGlobeReset = useCallback(() => {
    setSelectedProvince(null);
    setSelectedDistrict(null);
    setCameraFocus({ type: 'globe', name: 'globe', triggerId: Date.now() });
  }, []);

  const onAddToTrip = useCallback((destination) => {
    setTripStops((prev) => {
      if (prev.length >= 10) return prev;
      if (prev.some((s) => s.id === destination.id)) return prev;
      return [...prev, destination];
    });
  }, []);

  const onRemoveStop = useCallback((id) => {
    setTripStops((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const onReorderStops = useCallback((newStops) => {
    setTripStops(newStops);
  }, []);

  const onClearTrip = useCallback(() => {
    setTripStops([]);
  }, []);

  return (
    <MapErrorBoundary>
      <GoCeylon
        selectedProvince={selectedProvince}
        onSelectProvince={handleProvinceSelect}
        selectedDistrict={selectedDistrict}
        onSelectDistrict={handleDistrictSelect}
        cameraFocus={cameraFocus}
        setCameraFocus={setCameraFocus}
        onGlobeReset={handleGlobeReset}
        isPanelCollapsed={isPanelCollapsed}
        onTogglePanelCollapse={() => setIsPanelCollapsed((v) => !v)}
        setIsPanelCollapsed={setIsPanelCollapsed}
        includeReturn={includeReturn}
        onToggleIncludeReturn={() => setIncludeReturn((v) => !v)}
        tripStops={tripStops}
        onAddToTrip={onAddToTrip}
        onRemoveStop={onRemoveStop}
        onReorderStops={onReorderStops}
        onClearTrip={onClearTrip}
      />
    </MapErrorBoundary>
  );
}
