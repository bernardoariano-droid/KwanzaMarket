import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Store,
  UserCheck,
  Navigation,
  LocateFixed,
  CheckCircle2,
  Clock,
  Route as RouteIcon,
  X,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { Product, UserRegistration } from '../types';
import {
  ANGOLA_CENTER,
  ANGOLA_PROVINCE_COORDS,
  LUANDA_CENTER,
  calculateDistanceKm,
} from '../data';
import { getGoogleMapsApiKey, reportPossibleQuotaError } from '../utils/maps';

interface MarketplaceMapSectionProps {
  registrations: UserRegistration[];
  products: Product[];
  selectedProvince: string;
  onSelectVendorFilter: (vendorName: string) => void;
  onSelectProvince: (province: string) => void;
}

type MapRoleFilter = 'all' | 'vendedor' | 'aluno';

interface RouteSummary {
  targetId: string;
  targetName: string;
  distanceMeters: number;
  durationMillis: number;
}

function MapPlaceSearch({
  onPlaceFound,
}: {
  onPlaceFound: (coords: { lat: number; lng: number }, label: string) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement>(null);
  const onPlaceFoundRef = useRef(onPlaceFound);

  useEffect(() => {
    onPlaceFoundRef.current = onPlaceFound;
  }, [onPlaceFound]);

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
          fields: ['location', 'viewport', 'displayName', 'formattedAddress'],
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
                map.setZoom(13);
              }
            }
            onPlaceFoundRef.current(
              coords,
              place.displayName || place.formattedAddress || 'Local pesquisado'
            );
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
    <div
      ref={containerRef}
      className="w-full rounded-xl border border-gray-300 bg-white overflow-hidden min-h-[42px]"
    />
  );
}

function RoutePolylineOverlay({
  origin,
  destination,
  targetId,
  targetName,
  onRouteComputed,
  onRouteError,
}: {
  origin: { lat: number; lng: number } | null;
  destination: { lat: number; lng: number } | null;
  targetId: string;
  targetName: string;
  onRouteComputed: (summary: RouteSummary | null) => void;
  onRouteError: (msg: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const onRouteComputedRef = useRef(onRouteComputed);
  const onRouteErrorRef = useRef(onRouteError);

  useEffect(() => {
    onRouteComputedRef.current = onRouteComputed;
    onRouteErrorRef.current = onRouteError;
  }, [onRouteComputed, onRouteError]);

  const originLat = origin?.lat ?? null;
  const originLng = origin?.lng ?? null;
  const destLat = destination?.lat ?? null;
  const destLng = destination?.lng ?? null;

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (
      !map ||
      !routesLib ||
      originLat === null ||
      originLng === null ||
      destLat === null ||
      destLng === null
    ) {
      return;
    }

    let cancelled = false;

    const request = {
      origin: { lat: originLat, lng: originLng },
      destination: { lat: destLat, lng: destLng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    void (routesLib.Route as unknown as {
      computeRoutes: (req: unknown) => Promise<{
        routes?: Array<{
          createPolylines: () => google.maps.Polyline[];
          viewport?: google.maps.LatLngBounds;
          distanceMeters?: number;
          durationMillis?: number;
        }>;
      }>;
    })
      .computeRoutes(request)
      .then(({ routes }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          onRouteErrorRef.current('Não foi possível traçar rota rodoviária entre estes pontos.');
          onRouteComputedRef.current(null);
          return;
        }
        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#15803D',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        onRouteErrorRef.current(null);
        onRouteComputedRef.current({
          targetId,
          targetName,
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        reportPossibleQuotaError(err);
        onRouteErrorRef.current('Não foi possível calcular a rota neste momento.');
        onRouteComputedRef.current(null);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, originLat, originLng, destLat, destLng, targetId, targetName]);

  return null;
}

function MapCenterController({
  focusCoords,
  zoom,
}: {
  focusCoords: { lat: number; lng: number } | null;
  zoom?: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusCoords) return;
    map.panTo(focusCoords);
    if (zoom) {
      map.setZoom(zoom);
    }
  }, [map, focusCoords, zoom]);

  return null;
}

function RegistrationPinMarker({
  registration,
  isSelected,
  productCount,
  distanceKm,
  onSelect,
  onFilterByVendor,
  onRequestRoute,
  canComputeRoute,
}: {
  registration: UserRegistration;
  isSelected: boolean;
  productCount: number;
  distanceKm: number | null;
  onSelect: (id: string | null) => void;
  onFilterByVendor: (vendorName: string) => void;
  onRequestRoute: (reg: UserRegistration) => void;
  canComputeRoute: boolean;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isSeller = registration.role === 'vendedor';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: registration.location.lat, lng: registration.location.lng }}
        onClick={() => onSelect(registration.id)}
        title={registration.vendorName || registration.name}
      >
        <Pin
          background={isSeller ? '#15803D' : '#2563EB'}
          borderColor={isSeller ? '#0B4F24' : '#1E3A8A'}
          glyphColor={isSeller ? '#FACC15' : '#FFFFFF'}
          scale={isSelected ? 1.25 : 1}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={290}
          onCloseClick={() => onSelect(null)}
        >
          <div className="p-1 text-gray-900 space-y-2 font-sans">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  isSeller
                    ? 'bg-emerald-100 text-[#15803D]'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {isSeller ? <Store className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                {isSeller ? 'Vendedor' : 'Comprador'}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Autorizado
              </span>
            </div>

            <div>
              <h4 className="font-bold text-sm text-gray-900 leading-snug">
                {registration.vendorName || registration.name}
              </h4>
              {isSeller && (
                <p className="text-[11px] text-gray-500">Responsável: {registration.name}</p>
              )}
              <p className="text-xs text-gray-600 mt-1 flex items-start gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#15803D] shrink-0 mt-0.5" />
                <span>
                  {registration.location.address} · {registration.location.province}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
              {isSeller && (
                <span className="font-semibold text-gray-800">
                  {productCount} {productCount === 1 ? 'produto' : 'produtos'}
                </span>
              )}
              {distanceKm !== null && (
                <span className="font-semibold text-[#15803D]">
                  · ~{distanceKm.toFixed(1)} km de si
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {isSeller && (
                <button
                  type="button"
                  onClick={() => onFilterByVendor(registration.vendorName || registration.name)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#15803D] text-white text-[11px] font-bold hover:bg-[#166534]"
                >
                  Ver Produtos
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
              {canComputeRoute && (
                <button
                  type="button"
                  onClick={() => onRequestRoute(registration)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FACC15] text-gray-900 text-[11px] font-bold hover:bg-[#EAB308]"
                >
                  <RouteIcon className="h-3 w-3" />
                  Rota
                </button>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function MarketplaceMapSection({
  registrations,
  products,
  selectedProvince,
  onSelectVendorFilter,
  onSelectProvince,
}: MarketplaceMapSectionProps) {
  const [roleFilter, setRoleFilter] = useState<MapRoleFilter>('all');
  const [includePending, setIncludePending] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [referencePoint, setReferencePoint] = useState<{
    coords: { lat: number; lng: number };
    label: string;
  } | null>(null);
  const [focusState, setFocusState] = useState<{
    coords: { lat: number; lng: number };
    zoom?: number;
  } | null>(null);
  const [routeTarget, setRouteTarget] = useState<UserRegistration | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const hasApiKey = Boolean(getGoogleMapsApiKey());
  const loadingStatus = useApiLoadingStatus();
  const mapsUnavailable =
    !hasApiKey ||
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE;

  const visibleRegistrations = useMemo(() => {
    return registrations
      .filter((reg) => reg.role === 'vendedor' || reg.role === 'aluno')
      .filter((reg) => (includePending ? reg.status !== 'rejected' : reg.status === 'approved'))
      .filter((reg) => roleFilter === 'all' || reg.role === roleFilter)
      .filter(
        (reg) =>
          selectedProvince === 'all' ||
          selectedProvince.includes('Digital') ||
          reg.location.province === selectedProvince
      )
      .sort((a, b) => {
        if (!referencePoint) return 0;
        return (
          calculateDistanceKm(referencePoint.coords, a.location) -
          calculateDistanceKm(referencePoint.coords, b.location)
        );
      });
  }, [registrations, includePending, roleFilter, selectedProvince, referencePoint]);

  const sellerCount = visibleRegistrations.filter((r) => r.role === 'vendedor').length;
  const buyerCount = visibleRegistrations.filter((r) => r.role === 'aluno').length;

  useEffect(() => {
    if (selectedProvince !== 'all' && ANGOLA_PROVINCE_COORDS[selectedProvince]) {
      setFocusState({
        coords: ANGOLA_PROVINCE_COORDS[selectedProvince],
        zoom: 11,
      });
    } else if (selectedProvince === 'all') {
      setFocusState({
        coords: ANGOLA_CENTER,
        zoom: 6,
      });
    }
  }, [selectedProvince]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoMessage('O seu navegador não suporta geolocalização GPS.');
      return;
    }
    setGeoMessage('A localizar a sua posição...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setReferencePoint({ coords, label: 'A sua localização atual' });
        setFocusState({ coords, zoom: 12 });
        setGeoMessage(null);
      },
      () => {
        setReferencePoint({ coords: LUANDA_CENTER, label: 'Centro de Luanda (Referência)' });
        setFocusState({ coords: LUANDA_CENTER, zoom: 11 });
        setGeoMessage('GPS indisponível. A usar Luanda como ponto de referência.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePlaceFound = useCallback((coords: { lat: number; lng: number }, label: string) => {
    setReferencePoint({ coords, label });
    setFocusState({ coords, zoom: 12 });
    setGeoMessage(null);
  }, []);

  const handleRequestRoute = useCallback(
    (target: UserRegistration) => {
      if (!referencePoint) {
        setReferencePoint({ coords: LUANDA_CENTER, label: 'Centro de Luanda (Referência)' });
      }
      setRouteTarget(target);
      setRouteError(null);
    },
    [referencePoint]
  );

  return (
    <section id="mapa-kwanza" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Top Controls Header */}
        <div className="p-5 sm:p-6 border-b border-gray-200 bg-gradient-to-r from-[#F4F7F5] via-white to-emerald-50/40">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#15803D] inline-flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5" />
                Google Maps · Rede Nacional
              </p>
              <h2 className="font-display text-2xl font-extrabold text-gray-900 tracking-tight mt-0.5">
                Localizar Vendedores e Compradores
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Encontre lojas autorizadas e pontos de compradores em todas as províncias de Angola.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                  roleFilter === 'all'
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                }`}
              >
                Todos ({sellerCount + buyerCount})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('vendedor')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                  roleFilter === 'vendedor'
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#15803D]'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] border border-[#FACC15]" />
                Vendedores ({sellerCount})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('aluno')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                  roleFilter === 'aluno'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-blue-600'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                Compradores ({buyerCount})
              </button>
            </div>
          </div>

          {/* Places Search + GPS + Route Banner */}
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-6">
              {!mapsUnavailable ? (
                <MapPlaceSearch onPlaceFound={handlePlaceFound} />
              ) : (
                <div className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs text-gray-500">
                  Pesquisa de moradas disponível quando a chave do Google Maps estiver ativa.
                </div>
              )}
            </div>

            <div className="lg:col-span-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] transition-colors"
              >
                <LocateFixed className="h-4 w-4" />
                Minha Localização (GPS)
              </button>

              {selectedProvince !== 'all' && (
                <button
                  type="button"
                  onClick={() => onSelectProvince('all')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 text-[#15803D] text-xs font-semibold hover:bg-emerald-100"
                >
                  Província: {selectedProvince}
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-600 ml-auto cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includePending}
                  onChange={(e) => setIncludePending(e.target.checked)}
                  className="rounded border-gray-300 text-[#15803D] focus:ring-[#15803D]"
                />
                Incluir pendentes
              </label>
            </div>
          </div>

          {geoMessage && <p className="text-xs text-[#15803D] font-medium mt-2">{geoMessage}</p>}
          {referencePoint && (
            <div className="mt-2.5 inline-flex items-center gap-2 text-xs bg-amber-50 border border-amber-200 text-amber-900 px-3 py-1.5 rounded-lg">
              <MapPin className="h-3.5 w-3.5 text-amber-700" />
              <span>
                Ponto de referência: <strong>{referencePoint.label}</strong> (ordenado por proximidade)
              </span>
              <button
                type="button"
                onClick={() => {
                  setReferencePoint(null);
                  setRouteTarget(null);
                  setRouteSummary(null);
                }}
                className="ml-1 text-amber-700 hover:text-amber-950"
                aria-label="Limpar ponto de referência"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Map + Side Directory */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Interactive Google Map Canvas */}
          <div className="lg:col-span-8 relative">
            {!mapsUnavailable ? (
              <div className="w-full h-[420px] lg:h-[520px] relative bg-[#E5ECE7]">
                <GoogleMap
                  id="kwanza-marketplace-map"
                  mapId="DEMO_MAP_ID"
                  defaultCenter={ANGOLA_CENTER}
                  defaultZoom={6}
                  gestureHandling="greedy"
                  streetViewControl={false}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  <MapCenterController
                    focusCoords={focusState?.coords ?? null}
                    zoom={focusState?.zoom}
                  />

                  {referencePoint && (
                    <AdvancedMarker
                      position={referencePoint.coords}
                      title={referencePoint.label}
                    >
                      <Pin
                        background="#FACC15"
                        borderColor="#CA8A04"
                        glyphColor="#111827"
                        scale={1.15}
                      />
                    </AdvancedMarker>
                  )}

                  {visibleRegistrations.map((reg) => {
                    const vendorLabel = reg.vendorName || reg.name;
                    const count = products.filter((p) => p.vendor === vendorLabel).length;
                    const dist = referencePoint
                      ? calculateDistanceKm(referencePoint.coords, reg.location)
                      : null;

                    return (
                      <RegistrationPinMarker
                        key={reg.id}
                        registration={reg}
                        isSelected={selectedId === reg.id}
                        productCount={count}
                        distanceKm={dist}
                        onSelect={setSelectedId}
                        onFilterByVendor={onSelectVendorFilter}
                        onRequestRoute={handleRequestRoute}
                        canComputeRoute={true}
                      />
                    );
                  })}

                  <RoutePolylineOverlay
                    origin={referencePoint?.coords ?? (routeTarget ? LUANDA_CENTER : null)}
                    destination={
                      routeTarget
                        ? { lat: routeTarget.location.lat, lng: routeTarget.location.lng }
                        : null
                    }
                    targetId={routeTarget?.id ?? ''}
                    targetName={routeTarget?.vendorName || routeTarget?.name || ''}
                    onRouteComputed={setRouteSummary}
                    onRouteError={setRouteError}
                  />
                </GoogleMap>

                {/* Active Route Summary Pill */}
                {(routeSummary || routeError) && (
                  <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-white/95 backdrop-blur-xs border border-gray-200 rounded-xl shadow-lg p-3 flex items-start justify-between gap-3">
                    <div className="text-xs">
                      {routeError ? (
                        <p className="text-red-600 font-medium">{routeError}</p>
                      ) : (
                        routeSummary && (
                          <>
                            <p className="font-bold text-gray-900">
                              Rota até {routeSummary.targetName}
                            </p>
                            <p className="text-[#15803D] font-semibold mt-0.5 tabular-nums">
                              {(routeSummary.distanceMeters / 1000).toFixed(1)} km ·{' '}
                              {Math.max(1, Math.round(routeSummary.durationMillis / 60000))} min de viagem
                            </p>
                          </>
                        )
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRouteTarget(null);
                        setRouteSummary(null);
                        setRouteError(null);
                      }}
                      className="text-gray-400 hover:text-gray-800"
                      aria-label="Fechar rota"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full h-[420px] lg:h-[520px] bg-[#F4F7F5] flex flex-col items-center justify-center p-8 text-center">
                <AlertTriangle className="h-10 w-10 text-amber-600 mb-3" />
                <h3 className="font-display text-lg font-bold text-gray-900">
                  Mapa Google Maps em configuração
                </h3>
                <p className="text-sm text-gray-600 max-w-md mt-1">
                  Pode continuar a consultar a lista lateral de vendedores e compradores por província e endereço.
                </p>
              </div>
            )}
          </div>

          {/* Right Directory List */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-gray-200 bg-[#F4F7F5]/60 flex flex-col max-h-[520px]">
            <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500">
              <span>Pontos Registados ({visibleRegistrations.length})</span>
              <span className="text-[#15803D]">Angola</span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-gray-200/80">
              {visibleRegistrations.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  Nenhum vendedor ou comprador encontrado para os filtros selecionados.
                </div>
              ) : (
                visibleRegistrations.map((reg) => {
                  const isSeller = reg.role === 'vendedor';
                  const isActive = selectedId === reg.id;
                  const dist = referencePoint
                    ? calculateDistanceKm(referencePoint.coords, reg.location)
                    : null;

                  return (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(reg.id);
                        setFocusState({
                          coords: { lat: reg.location.lat, lng: reg.location.lng },
                          zoom: 13,
                        });
                      }}
                      className={`w-full text-left p-4 transition-colors flex items-start gap-3 ${
                        isActive
                          ? 'bg-emerald-50/90 border-l-4 border-l-[#15803D]'
                          : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSeller
                            ? 'bg-emerald-100 text-[#15803D]'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {isSeller ? <Store className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-sm font-bold text-gray-900 truncate">
                            {reg.vendorName || reg.name}
                          </p>
                          {reg.status === 'approved' ? (
                            <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-0.5 shrink-0">
                              <CheckCircle2 className="h-3 w-3" /> Autorizado
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-amber-700 inline-flex items-center gap-0.5 shrink-0">
                              <Clock className="h-3 w-3" /> Pendente
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600 truncate mt-0.5">
                          {reg.location.address}
                        </p>
                        <div className="flex items-center justify-between mt-1.5 text-[11px] text-gray-500">
                          <span className="font-semibold text-gray-700">
                            {reg.location.province}
                          </span>
                          {dist !== null && (
                            <span className="font-bold text-[#15803D] tabular-nums">
                              ~{dist.toFixed(1)} km
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
