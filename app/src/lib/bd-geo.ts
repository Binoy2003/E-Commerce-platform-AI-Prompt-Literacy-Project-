import bdGeoData from "./bd-geo.json";

export interface BdDistrict {
  name_en: string;
  name_bn: string;
  upazilas: string[];
}

export interface BdDivision {
  name_en: string;
  name_bn: string;
  districts: BdDistrict[];
}

export const TOTAL_BD_DIVISIONS = 8;
export const TOTAL_BD_DISTRICTS = 64;

export function getDivisions(): BdDivision[] {
  return bdGeoData.divisions as BdDivision[];
}

export function getDistrictsByDivision(divisionEn: string): BdDistrict[] {
  const div = getDivisions().find(
    (d) => d.name_en.toLowerCase() === divisionEn.trim().toLowerCase()
  );
  return div ? div.districts : [];
}

export function getUpazilasByDistrict(
  divisionEn: string,
  districtEn: string
): string[] {
  const districts = getDistrictsByDivision(divisionEn);
  const dist = districts.find(
    (d) => d.name_en.toLowerCase() === districtEn.trim().toLowerCase()
  );
  return dist ? dist.upazilas : [];
}

export function isValidBdLocation(
  divisionEn: string,
  districtEn: string
): boolean {
  const districts = getDistrictsByDivision(divisionEn);
  return districts.some(
    (d) => d.name_en.toLowerCase() === districtEn.trim().toLowerCase()
  );
}

export function isValidBdUpazila(
  divisionEn: string,
  districtEn: string,
  upazila: string
): boolean {
  const upazilas = getUpazilasByDistrict(divisionEn, districtEn);
  const needle = upazila.trim().toLowerCase();
  return upazilas.some((u) => u.toLowerCase() === needle);
}
