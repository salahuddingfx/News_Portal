export interface DistrictLocation {
  name: string
  upazilas: string[]
}

export interface DivisionLocation {
  name: string
  districts: DistrictLocation[]
}

const district = (name: string, upazilas: string[] = []): DistrictLocation => ({
  name,
  upazilas,
})

export const COX_BAZAR_UPAZILAS = [
  'কক্সবাজার সদর',
  'উখিয়া',
  'টেকনাফ',
  'চকরিয়া',
  'রামু',
  'মহেশখালী',
  'কুতুবদিয়া',
  'পেকুয়া',
  'ঈদগাঁও',
]

export const LOCATIONS: DivisionLocation[] = [
  {
    name: 'ঢাকা',
    districts: [
      district('ঢাকা'),
      district('গাজীপুর'),
      district('কিশোরগঞ্জ'),
      district('মানিকগঞ্জ'),
      district('মুন্সিগঞ্জ'),
      district('নারায়ণগঞ্জ'),
      district('নরসিংদী'),
      district('টাঙ্গাইল'),
      district('ফরিদপুর'),
      district('গোপালগঞ্জ'),
      district('মাদারীপুর'),
      district('রাজবাড়ী'),
      district('শরীয়তপুর'),
    ],
  },
  {
    name: 'চট্টগ্রাম',
    districts: [
      district('চট্টগ্রাম'),
      district('কক্সবাজার', COX_BAZAR_UPAZILAS),
      district('কুমিল্লা'),
      district('ব্রাহ্মণবাড়িয়া'),
      district('চাঁদপুর'),
      district('ফেনী'),
      district('লক্ষ্মীপুর'),
      district('নোয়াখালী'),
      district('খাগড়াছড়ি'),
      district('রাঙ্গামাটি'),
      district('বান্দরবান'),
    ],
  },
  {
    name: 'রাজশাহী',
    districts: [
      district('রাজশাহী'),
      district('নাটোর'),
      district('নওগাঁ'),
      district('চাঁপাইনবাবগঞ্জ'),
      district('পাবনা'),
      district('সিরাজগঞ্জ'),
      district('বগুড়া'),
      district('জয়পুরহাট'),
    ],
  },
  {
    name: 'খুলনা',
    districts: [
      district('খুলনা'),
      district('বাগেরহাট'),
      district('সাতক্ষীরা'),
      district('যশোর'),
      district('ঝিনাইদহ'),
      district('মাগুরা'),
      district('নড়াইল'),
      district('কুষ্টিয়া'),
      district('চুয়াডাঙ্গা'),
      district('মেহেরপুর'),
    ],
  },
  {
    name: 'বরিশাল',
    districts: [
      district('বরিশাল'),
      district('পটুয়াখালী'),
      district('ভোলা'),
      district('পিরোজপুর'),
      district('বরগুনা'),
      district('ঝালকাঠি'),
    ],
  },
  {
    name: 'সিলেট',
    districts: [
      district('সিলেট'),
      district('মৌলভীবাজার'),
      district('হবিগঞ্জ'),
      district('সুনামগঞ্জ'),
    ],
  },
  {
    name: 'রংপুর',
    districts: [
      district('রংপুর'),
      district('দিনাজপুর'),
      district('গাইবান্ধা'),
      district('কুড়িগ্রাম'),
      district('লালমনিরহাট'),
      district('নীলফামারী'),
      district('পঞ্চগড়'),
      district('ঠাকুরগাঁও'),
    ],
  },
  {
    name: 'ময়মনসিংহ',
    districts: [
      district('ময়মনসিংহ'),
      district('জামালপুর'),
      district('নেত্রকোনা'),
      district('শেরপুর'),
    ],
  },
]

export const DEFAULT_LOCATION = {
  division: 'চট্টগ্রাম',
  district: 'কক্সবাজার',
  upazila: '',
}

export function getDivisionLocation(name: string) {
  return LOCATIONS.find((division) => division.name === name)
}

export function getDistrictLocation(divisionName: string, districtName: string) {
  return getDivisionLocation(divisionName)?.districts.find(
    (item) => item.name === districtName
  )
}
