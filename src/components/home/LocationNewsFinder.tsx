'use client'

import { useState } from 'react'
import { ChevronDown, MapPin, Search } from 'lucide-react'
import {
  DEFAULT_LOCATION,
  getDistrictLocation,
  getDivisionLocation,
  LOCATIONS,
} from '@/lib/locationData'

interface LocationNewsFinderProps {
  initialDivision?: string
  initialDistrict?: string
  initialUpazila?: string
}

const selectClass =
  'h-11 w-full appearance-none rounded-md border border-[#c9dcec] bg-white px-3 pr-9 text-sm text-[#2F343F] outline-none transition focus:border-[#D12026] focus:ring-2 focus:ring-[#D12026]/15 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-[#121212] dark:text-white dark:focus:border-[#D12026]'

export function LocationNewsFinder({
  initialDivision = DEFAULT_LOCATION.division,
  initialDistrict = DEFAULT_LOCATION.district,
  initialUpazila = '',
}: LocationNewsFinderProps) {
  const initialDivisionData =
    getDivisionLocation(initialDivision) || getDivisionLocation(DEFAULT_LOCATION.division)!
  const safeDistrict = initialDivisionData.districts.some(
    (item) => item.name === initialDistrict
  )
    ? initialDistrict
    : initialDivisionData.districts[0]?.name || ''
  const safeUpazila =
    getDistrictLocation(initialDivisionData.name, safeDistrict)?.upazilas.includes(
      initialUpazila
    )
      ? initialUpazila
      : ''

  const [division, setDivision] = useState(initialDivisionData.name)
  const [district, setDistrict] = useState(safeDistrict)
  const [upazila, setUpazila] = useState(safeUpazila)

  const districts = getDivisionLocation(division)?.districts || []
  const upazilas = getDistrictLocation(division, district)?.upazilas || []

  const changeDivision = (value: string) => {
    setDivision(value)
    setDistrict(getDivisionLocation(value)?.districts[0]?.name || '')
    setUpazila('')
  }

  const changeDistrict = (value: string) => {
    setDistrict(value)
    setUpazila('')
  }

  return (
    <section className="section-padding">
      <div className="main-container">
        <div className="rounded-lg border border-[#d5e6f4] bg-[#edf5fc] p-4 shadow-sm dark:border-gray-700 dark:bg-[#19232e] sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#D12026] shadow-sm dark:bg-[#121212]">
                <MapPin className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-bold leading-tight text-[#2F343F] dark:text-white">
                  আমার এলাকার খবর
                </h2>
                <p className="mt-0.5 text-xs text-[#607184] dark:text-gray-400 sm:text-sm">
                  বিভাগ, জেলা ও উপজেলা বেছে নিন
                </p>
              </div>
            </div>

            <form
              action="/location"
              method="get"
              className="grid min-w-0 flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              <div className="relative min-w-0">
                <select
                  name="division"
                  aria-label="বিভাগ"
                  value={division}
                  onChange={(event) => changeDivision(event.target.value)}
                  className={selectClass}
                >
                  {LOCATIONS.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} বিভাগ
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#607184] dark:text-gray-400"
                  aria-hidden="true"
                />
              </div>

              <div className="relative min-w-0">
                <select
                  name="district"
                  aria-label="জেলা"
                  value={district}
                  onChange={(event) => changeDistrict(event.target.value)}
                  className={selectClass}
                >
                  {districts.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} জেলা
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#607184] dark:text-gray-400"
                  aria-hidden="true"
                />
              </div>

              <div className="relative min-w-0">
                <select
                  name="upazila"
                  aria-label="উপজেলা"
                  value={upazila}
                  onChange={(event) => setUpazila(event.target.value)}
                  disabled={!upazilas.length}
                  className={selectClass}
                >
                  <option value="">{upazilas.length ? 'সব উপজেলা' : 'উপজেলা'}</option>
                  {upazilas.map((item) => (
                    <option key={item} value={item}>
                      {item} উপজেলা
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#607184] dark:text-gray-400"
                  aria-hidden="true"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#D12026] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#b01a1f] focus:outline-none focus:ring-2 focus:ring-[#D12026] focus:ring-offset-1 dark:focus:ring-offset-[#19232e] sm:col-span-2 xl:col-span-1"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                খুঁজুন
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
