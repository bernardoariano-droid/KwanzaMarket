import React, { useState } from 'react';
import { MapPin, Building2, Home } from 'lucide-react';
import { GeoLocation } from '../types';
import {
  ANGOLA_PROVINCE_COORDS,
  ANGOLA_PROVINCES,
  getMunicipalitiesByProvince,
} from '../data';

interface LocationPickerProps {
  value: GeoLocation;
  onChange: (next: GeoLocation) => void;
  label?: string;
}

export function LocationPicker({
  value,
  onChange,
  label = 'Localização (Província, Município e Endereço)',
}: LocationPickerProps) {
  const province = value?.province || 'Luanda';
  const municipalities = getMunicipalitiesByProvince(province);
  const currentMunicipality = value?.municipality || '';
  const isPresetMunicipality =
    !currentMunicipality || municipalities.includes(currentMunicipality);
  const [useCustomMunicipality, setUseCustomMunicipality] = useState(
    Boolean(currentMunicipality && !isPresetMunicipality)
  );

  const handleProvinceChange = (nextProvince: string) => {
    const coords =
      ANGOLA_PROVINCE_COORDS[nextProvince] || ANGOLA_PROVINCE_COORDS.Luanda;
    const nextMunicipalities = getMunicipalitiesByProvince(nextProvince);
    setUseCustomMunicipality(false);

    onChange({
      ...value,
      province: nextProvince,
      municipality: nextMunicipalities[0] || '',
      address:
        value.address && !value.address.endsWith(', Angola')
          ? value.address
          : `${nextMunicipalities[0] ? `${nextMunicipalities[0]}, ` : ''}${nextProvince}, Angola`,
      lat: coords.lat,
      lng: coords.lng,
    });
  };

  const handleMunicipalitySelect = (selected: string) => {
    if (selected === '__custom__') {
      setUseCustomMunicipality(true);
      onChange({
        ...value,
        municipality: '',
      });
      return;
    }

    setUseCustomMunicipality(false);
    onChange({
      ...value,
      municipality: selected,
    });
  };

  return (
    <div className="space-y-3 bg-[#F4F7F5] border border-gray-200 rounded-xl p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-gray-700 inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
          {label}
        </span>
        <span className="text-[11px] font-semibold text-[#15803D]">
          Angola · 18 Províncias
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
            Província
          </label>
          <select
            value={province}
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
            Município
          </label>
          <div className="relative">
            <Building2 className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={
                useCustomMunicipality
                  ? '__custom__'
                  : currentMunicipality || municipalities[0] || '__custom__'
              }
              onChange={(e) => handleMunicipalitySelect(e.target.value)}
              className="block w-full pl-8 pr-3 py-2 text-xs font-semibold border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#15803D]"
            >
              {municipalities.map((mun) => (
                <option key={mun} value={mun}>
                  {mun}
                </option>
              ))}
              <option value="__custom__">Outro município / comuna...</option>
            </select>
          </div>
        </div>
      </div>

      {useCustomMunicipality && (
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
            Nome do Município / Comuna
          </label>
          <input
            type="text"
            value={currentMunicipality}
            onChange={(e) =>
              onChange({
                ...value,
                municipality: e.target.value,
              })
            }
            placeholder="Escreva o município ou comuna"
            className="block w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#15803D]"
          />
        </div>
      )}

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
          Bairro, Rua e Outros Endereços / Ponto de Referência
        </label>
        <div className="relative">
          <Home className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={value.address}
            onChange={(e) =>
              onChange({
                ...value,
                address: e.target.value,
              })
            }
            placeholder="Ex: Bairro Talatona, Rua 4, junto ao Mercado Municipal"
            className="block w-full pl-8 pr-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#15803D]"
          />
        </div>
      </div>

      <p className="text-[11px] text-gray-600 bg-white border border-gray-200 rounded-lg px-3 py-2 flex items-center gap-2">
        <MapPin className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
        <span className="truncate">
          <strong>Resumo:</strong>{' '}
          {[value.address, value.municipality, province]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </p>
    </div>
  );
}
