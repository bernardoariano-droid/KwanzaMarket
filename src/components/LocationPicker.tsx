import React, { useEffect, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
  useApiLoadingStatus,
  APILoadingStatus,
  MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin, AlertTriangle } from 'lucide-react';
import { GeoLocation } from '../types';
import { ANGOLA_PROVINCE_COORDS, ANGOLA_PROVINCES } from '../data';
import { getGoogleMapsApiKey, reportPossibleQuotaError } from '../utils/maps';

interface LocationPickerProps {
  value: GeoLocation;
  onChange: (next: GeoLocation) => void;
  mapId?: string;
  heightClassName?: string;
  label?: string;
}

function PlaceSearchControl({
  onPlacePicked,
  province,
}: {
  onPlacePicked: (coords: { lat: number; lng: number }, address: string, placeId?: string) => void;
  province: string;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement>(null);
  const onPlacePickedRef = useRef(onPlacePicked);
  const provinceRef = useRef(province);

  useEffect(() => {
    onPlacePickedRef.current = onPlacePicked;
    provinceRef.current = province;
  }, [onPlacePicked, province]);

  useEffect(() => {
    if (!placesLib || !containerRef.current) return;

    const autocomplete = new placesLib.PlaceAutocompleteElement({
      includedRegionCodes: ['ao'],
    });
    autocomplete.style.width = '100%';
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(autocomplete);

    const handleSelect = (e: Event) => {
      const event = e as google.maps.places.PlacePredictionSelectEvent;
      if (!event.placePrediction) return;
      const place = event.placePrediction.toPlace();

      void place
        .fetchFields({
          fields: ['location', 'viewport', 'displayName', 'formattedAddress', 'id'],
        })
        .then(() => {
          if (place.location) {
            const coords = {
              lat: place.location.lat(),
              lng: place.location.lng(),
            };
            if (map) {
              if (place.viewport) {
                map.fitBounds(place.viewport);
              } else {
                map.setCenter(coords);
                map.setZoom(14);
              }
            }
            const labelText =
              place.formattedAddress ||
              place.displayName ||
              `${provinceRef.current}, Angola`;
            onPlacePickedRef.current(coords, labelText, place.id);
          }
        })
        .catch((err: unknown) => {
          reportPossibleQuotaError(err);
        });
    };

    autocomplete.addEventListener('gmp-select', handleSelect);
    return () => {
      autocomplete.removeEventListener('gmp-select', handleSelect);
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [placesLib, map]);

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="w-full rounded-xl border border-gray-300 bg-white overflow-hidden min-h-[42px]"
      />
    </div>
  );
}

function MapViewportSync({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  const prevRef = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!map) return;
    if (
      prevRef.current &&
      Math.abs(prevRef.current.lat - center.lat) < 0.0001 &&
      Math.abs(prevRef.current.lng - center.lng) < 0.0001
    ) {
      return;
    }
    prevRef.current = center;
    map.panTo(center);
  }, [map, center]);

  return null;
}

export function LocationPicker({
  value,
  onChange,
  mapId = 'location-picker-map',
  heightClassName = 'h-[230px]',
  label = 'Localização no Google Maps',
}: LocationPickerProps) {
  const hasApiKey = Boolean(getGoogleMapsApiKey());
  const loadingStatus = useApiLoadingStatus();
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const handleProvinceChange = (nextProvince: string) => {
    const coords = ANGOLA_PROVINCE_COORDS[nextProvince] || ANGOLA_PROVINCE_COORDS.Luanda;
    onChange({
      ...value,
      province: nextProvince,
      lat: coords.lat,
      lng: coords.lng,
      address: value.address || `${nextProvince}, Angola`,
    });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocalização não suportada neste navegador.');
      return;
    }
    setGeoStatus('A obter coordenadas...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        onChange({
          ...value,
          lat: nextCoords.lat,
          lng: nextCoords.lng,
          address: `GPS (${nextCoords.lat.toFixed(4)}, ${nextCoords.lng.toFixed(4)}) · ${value.province}`,
        });
        setGeoStatus(null);
      },
      () => {
        setGeoStatus('Não foi possível obter a localização GPS. Clique diretamente no mapa.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleMapClick = (ev: MapMouseEvent) => {
    const latLng = ev.detail.latLng;
    if (!latLng) return;
    const nextLat = Number(latLng.lat.toFixed(6));
    const nextLng = Number(latLng.lng.toFixed(6));
    onChange({
      ...value,
      lat: nextLat,
      lng: nextLng,
      address: value.municipality
        ? `${value.municipality}, ${value.province}`
        : `${value.province}, Angola (${nextLat.toFixed(3)}, ${nextLng.toFixed(3)})`,
    });
  };

  const mapsFailed =
    !hasApiKey ||
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE;

  return (
    <div className="space-y-3 bg-[#F4F7F5] border border-gray-200 rounded-xl p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-gray-700 inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
          {label}
        </span>
        <button
          type="button"
          onClick={handleUseMyLocation}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] bg-white border border-emerald-200 hover:bg-emerald-50 px-2.5 py-1 rounded-full transition-colors"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          Usar GPS Atual
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
            Província
          </label>
          <select
            value={value.province}
            onChange={(e) => handleProvinceChange(e.target.value)}
            className="block w-full px-3 py-2 text-xs font-semibold border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#15803D]"
          >
            {ANGOLA_PROVINCES.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
            Bairro / Endereço
          </label>
          <input
            type="text"
            value={value.address}
            onChange={(e) => onChange({ ...value, address: e.target.value })}
            placeholder="Ex: Talatona, Rua 4"
            className="block w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#15803D]"
          />
        </div>
      </div>

      {!mapsFailed ? (
        <>
          <PlaceSearchControl
            province={value.province}
            onPlacePicked={(coords, address, placeId) => {
              onChange({
                ...value,
                lat: Number(coords.lat.toFixed(6)),
                lng: Number(coords.lng.toFixed(6)),
                address,
                placeId,
              });
            }}
          />

          <div className={`w-full ${heightClassName} rounded-xl overflow-hidden border border-gray-300 relative bg-[#E5ECE7]`}>
            <GoogleMap
              id={mapId}
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: value.lat, lng: value.lng }}
              defaultZoom={12}
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              onClick={handleMapClick}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <MapViewportSync center={{ lat: value.lat, lng: value.lng }} />
              <AdvancedMarker position={{ lat: value.lat, lng: value.lng }}>
                <Pin background="#15803D" borderColor="#0B4F24" glyphColor="#FACC15" />
              </AdvancedMarker>
            </GoogleMap>
          </div>

          <p className="text-[11px] text-gray-500 flex items-center justify-between gap-2">
            <span>Pesquise um local ou clique no mapa para ajustar o pin.</span>
            <span className="font-mono text-gray-600 tabular-nums shrink-0">
              {value.lat.toFixed(4)}, {value.lng.toFixed(4)}
            </span>
          </p>
        </>
      ) : (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            Mapa interativo indisponível neste momento. A província e o endereço serão guardados com coordenadas regionais ({value.lat.toFixed(3)}, {value.lng.toFixed(3)}).
          </span>
        </div>
      )}

      {geoStatus && <p className="text-[11px] text-[#15803D] font-medium">{geoStatus}</p>}
    </div>
  );
}
