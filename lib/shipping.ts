import "server-only";

export type DeliveryMethod = "STANDARD" | "EXPRESS";

export type ShippingAddress = {
  country: string;
  state: string;
  city: string;
};

export const SHIPPING_CONFIG = {
  expressSurcharge: 200_000,
  pickupEnabled: false,

  rates: {
    LAGOS_MAINLAND: 350_000,
    LAGOS_ISLAND: 650_000,
    EXTENDED_LAGOS: 950_000,
    SOUTH_WEST: 550_000,
    OTHER_STATES: 750_000,
  },
} as const;

export type ShippingZone =
  keyof typeof SHIPPING_CONFIG.rates;

export type ShippingOption = {
  method: DeliveryMethod;
  label: string;
  description: string;
  fee: number;
};

const ZONE_LABELS: Record<ShippingZone, string> = {
  LAGOS_MAINLAND: "Lagos Mainland",
  LAGOS_ISLAND: "Lagos Island",
  EXTENDED_LAGOS: "Extended Lagos",
  SOUTH_WEST: "South West",
  OTHER_STATES: "Other Nigerian states",
};

const LAGOS_MAINLAND = [
  "ikeja",
  "yaba",
  "surulere",
  "maryland",
  "gbagada",
  "oshodi",
  "mushin",
  "ojuelegba",
  "ilupeju",
  "anthony",
  "ogba",
  "ojodu",
  "agege",
  "magodo",
  "ketu",
  "mile 12",
  "bariga",
  "shomolu",
  "somolu",
  "ebute metta",
  "lagos mainland",
  "festac",
  "am u wo odofin",
  "amuwo odofin",
  "isolo",
  "okota",
  "apapa",
  "ijeshatedo",
];

const LAGOS_ISLAND = [
  "lagos island",
  "ikoyi",
  "victoria island",
  "vi",
  "oniru",
  "lekki phase 1",
  "lekki phase one",
  "banana island",
  "obalende",
  "ikate",
  "ilasan",
];

const EXTENDED_LAGOS = [
  "ajah",
  "sangotedo",
  "abraham adesanya",
  "awoyaya",
  "ibeju lekki",
  "ibeju",
  "epe",
  "ikorodu",
  "igbogbo",
  "baiyeku",
  "badagry",
  "ojo",
  "alaba",
  "iyana ipaja",
  "ayobo",
  "abule egba",
  "agbado",
  "igando",
  "ikotun",
  "egbeda",
  "idimu",
  "isheri",
  "agbara",
  "iyana iba",
  "lakowe",
  "bogije",
  "eleko",
  "ajah badore",
  "badore",
  "addo",
];

const SOUTH_WEST_STATES = [
  "ogun",
  "oyo",
  "osun",
  "ondo",
  "ekiti",
];

const OTHER_NIGERIAN_STATES = [
  "abia",
  "adamawa",
  "akwa ibom",
  "anambra",
  "bauchi",
  "bayelsa",
  "benue",
  "borno",
  "cross river",
  "delta",
  "ebonyi",
  "edo",
  "enugu",
  "gombe",
  "imo",
  "jigawa",
  "kaduna",
  "kano",
  "katsina",
  "kebbi",
  "kogi",
  "kwara",
  "nasarawa",
  "niger",
  "plateau",
  "rivers",
  "sokoto",
  "taraba",
  "yobe",
  "zamfara",
  "fct",
  "abuja",
  "federal capital territory",
  "fct abuja",
  "abuja fct",
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeState(value: string) {
  return normalize(value)
    .replace(/\s+state$/, "")
    .trim();
}

export function resolveShippingZone(
  address: ShippingAddress,
): ShippingZone | null {
  const country = normalize(address.country);
  const state = normalizeState(address.state);
  const city = normalize(address.city);

  if (!["nigeria", "ng", "nga"].includes(country)) {
    return null;
  }

  if (state === "lagos") {
    if (EXTENDED_LAGOS.includes(city)) {
      return "EXTENDED_LAGOS";
    }

    if (LAGOS_ISLAND.includes(city)) {
      return "LAGOS_ISLAND";
    }

    if (LAGOS_MAINLAND.includes(city)) {
      return "LAGOS_MAINLAND";
    }

    // Do not guess a delivery rate for unknown Lagos areas.
    return null;
  }

  if (SOUTH_WEST_STATES.includes(state)) {
    return "SOUTH_WEST";
  }

  if (OTHER_NIGERIAN_STATES.includes(state)) {
    return "OTHER_STATES";
  }

  return null;
}

export function getShippingOptions(
  address: ShippingAddress,
): {
  zone: ShippingZone;
  zoneLabel: string;
  options: ShippingOption[];
} | null {
  const zone = resolveShippingZone(address);

  if (!zone) {
    return null;
  }

  const standardFee = SHIPPING_CONFIG.rates[zone];

  const options: ShippingOption[] = [
    {
      method: "STANDARD",
      label: "Standard delivery",
      description: "Regular delivery to your selected address.",
      fee: standardFee,
    },
  ];

  const expressEligible =
    zone === "LAGOS_MAINLAND" ||
    zone === "LAGOS_ISLAND" ||
    zone === "EXTENDED_LAGOS";

  if (expressEligible) {
    options.push({
      method: "EXPRESS",
      label: "Express delivery",
      description: "Priority delivery to eligible Lagos locations.",
      fee: standardFee + SHIPPING_CONFIG.expressSurcharge,
    });
  }

  return {
    zone,
    zoneLabel: ZONE_LABELS[zone],
    options,
  };
}

export function calculateShipping(
  address: ShippingAddress,
  method: DeliveryMethod,
) {
  const shipping = getShippingOptions(address);

  if (!shipping) {
    return null;
  }

  const option = shipping.options.find(
    (item) => item.method === method,
  );

  if (!option) {
    return null;
  }

  return {
    zone: shipping.zone,
    zoneLabel: shipping.zoneLabel,
    method: option.method,
    fee: option.fee,
  };
}