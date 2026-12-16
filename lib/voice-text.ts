import { FOOD_LABELS, SLOT_LABELS, type Medicine } from "@/lib/types"

const SLOT_TE: Record<string, string> = {
  morning: "ఉదయం",
  afternoon: "మధ్యాహ్నం",
  evening: "సాయంత్రం",
  night: "రాత్రి",
}

const FOOD_TE: Record<string, string> = {
  before: "భోజనానికి ముందు",
  after: "భోజనం తర్వాత",
  with: "భోజనంతో కలిపి",
  any: "భోజనంతో లేదా భోజనం లేకుండా",
}

export function englishMedicineText(medicines: Pick<Medicine, "name" | "dosage" | "timings" | "food" | "instructions">[]): string {
  if (medicines.length === 0) return ""
  return medicines
    .map((medicine) => {
      const times = medicine.timings.length > 0 ? medicine.timings.map((slot) => SLOT_LABELS[slot].toLowerCase()).join(", ") : "only when needed"
      const parts = [
        `Medicine ${medicine.name}${medicine.dosage ? `, ${medicine.dosage}` : ""}.`,
        `Take in the ${times}.`,
        `${FOOD_LABELS[medicine.food]}.`,
      ]
      if (medicine.instructions) parts.push(`Instructions: ${medicine.instructions}.`)
      return parts.join(" ")
    })
    .join(" Next medicine. ")
}

export function teluguMedicineText(medicines: Pick<Medicine, "name" | "dosage" | "timings" | "food" | "instructions">[]): string {
  if (medicines.length === 0) return ""
  return medicines
    .map((medicine) => {
      const times = medicine.timings.length > 0 ? medicine.timings.map((slot) => SLOT_TE[slot]).join(", ") : "అవసరమైనప్పుడు మాత్రమే"
      const parts = [
        `${medicine.name}${medicine.dosage ? ` ${medicine.dosage}` : ""} మందు.`,
        `${times} తీసుకోండి.`,
        `${FOOD_TE[medicine.food]}.`,
      ]
      if (medicine.instructions) parts.push(`సూచనలు: ${medicine.instructions}.`)
      return parts.join(" ")
    })
    .join(" తర్వాత మందు. ")
}
