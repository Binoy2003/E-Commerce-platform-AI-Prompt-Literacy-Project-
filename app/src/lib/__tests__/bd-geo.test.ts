import { describe, it, expect } from "vitest";
import {
  getDivisions,
  getDistrictsByDivision,
  getUpazilasByDistrict,
  isValidBdLocation,
  isValidBdUpazila,
  TOTAL_BD_DIVISIONS,
  TOTAL_BD_DISTRICTS,
} from "../bd-geo";

describe("Bangladesh Geo Hierarchy (bd-geo)", () => {
  it("contains exactly 8 divisions and 64 total districts", () => {
    const divisions = getDivisions();
    expect(divisions.length).toBe(TOTAL_BD_DIVISIONS);
    expect(TOTAL_BD_DIVISIONS).toBe(8);

    let totalDistricts = 0;
    const allDistrictNames = new Set<string>();

    for (const div of divisions) {
      const districts = getDistrictsByDivision(div.name_en);
      totalDistricts += districts.length;
      for (const dist of districts) {
        allDistrictNames.add(dist.name_en.toLowerCase());
      }
    }

    expect(totalDistricts).toBe(TOTAL_BD_DISTRICTS);
    expect(TOTAL_BD_DISTRICTS).toBe(64);
    expect(allDistrictNames.size).toBe(64);
  });

  it("correctly handles Dhaka, Tangail, Sylhet, and Jashore lookups", () => {
    const dhakaDistricts = getDistrictsByDivision("Dhaka");
    expect(dhakaDistricts.length).toBe(13);
    expect(dhakaDistricts.some((d) => d.name_en === "Tangail")).toBe(true);

    const tangailUpazilas = getUpazilasByDistrict("Dhaka", "Tangail");
    expect(tangailUpazilas).toContain("Tangail Sadar");
    expect(tangailUpazilas).toContain("Madhupur");

    const sylhetDistricts = getDistrictsByDivision("Sylhet");
    expect(sylhetDistricts.length).toBe(4);
    expect(sylhetDistricts.some((d) => d.name_en === "Sylhet")).toBe(true);
    const sylhetUpazilas = getUpazilasByDistrict("Sylhet", "Sylhet");
    expect(sylhetUpazilas).toContain("Sylhet Sadar");

    const khulnaDistricts = getDistrictsByDivision("Khulna");
    expect(khulnaDistricts.some((d) => d.name_en === "Jashore")).toBe(true);
    const jashoreUpazilas = getUpazilasByDistrict("Khulna", "Jashore");
    expect(jashoreUpazilas).toContain("Jashore Sadar");
    expect(jashoreUpazilas).toContain("Jhikargacha");
  });

  it("rejects invalid divisions, districts, and upazilas", () => {
    expect(isValidBdLocation("Atlantis", "Dhaka")).toBe(false);
    expect(isValidBdLocation("Dhaka", "Gotham")).toBe(false);
    expect(isValidBdUpazila("Dhaka", "Dhaka", "Dhanmondi")).toBe(true);
    expect(isValidBdUpazila("Dhaka", "Dhaka", "Dohar")).toBe(true);
    expect(isValidBdUpazila("Chattogram", "Chattogram", "Fatikchhari")).toBe(true);
    expect(isValidBdUpazila("Dhaka", "Dhaka", "FakeThana")).toBe(false);
    expect(getDistrictsByDivision("Nonexistent")).toEqual([]);
    expect(getUpazilasByDistrict("Dhaka", "Nonexistent")).toEqual([]);
  });
});
