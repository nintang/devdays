import { CtProvider } from "@/lib/types/climatetrace";

export const mockProviders: CtProvider[] = [
  {
    provider_id: "watttime",
    name: "WattTime",
    sectors: ["power"],
    methodology_url: "https://watttime.org/methodology",
    update_cadence: "daily",
    attribution: "CC BY 4.0 – Climate TRACE coalition"
  },
  {
    provider_id: "gem",
    name: "Global Energy Monitor",
    sectors: ["power", "oil_and_gas", "coal_mining"],
    methodology_url: "https://globalenergymonitor.org/methodology",
    update_cadence: "monthly",
    attribution: "CC BY 4.0 – Climate TRACE coalition"
  },
  {
    provider_id: "transitionzero",
    name: "TransitionZero",
    sectors: ["power", "oil_and_gas"],
    methodology_url: "https://transitionzero.org/methodology",
    update_cadence: "quarterly",
    attribution: "CC BY 4.0 – Climate TRACE coalition"
  },
  {
    provider_id: "climate_trace",
    name: "Climate TRACE",
    sectors: ["power", "oil_and_gas", "coal_mining", "cement", "steel", "aviation", "shipping", "road_transportation", "waste"],
    methodology_url: "https://climatetrace.org/methodology",
    update_cadence: "annual",
    attribution: "CC BY 4.0 – Climate TRACE coalition"
  },
  {
    provider_id: "carbon_monitor",
    name: "Carbon Monitor",
    sectors: ["power", "industry", "transportation"],
    methodology_url: "https://carbonmonitor.org/methodology",
    update_cadence: "monthly",
    attribution: "CC BY 4.0 – Climate TRACE coalition"
  },
  {
    provider_id: "iea",
    name: "International Energy Agency",
    sectors: ["power", "oil_and_gas", "industry"],
    methodology_url: "https://iea.org/methodology",
    update_cadence: "quarterly",
    attribution: "CC BY 4.0 – Climate TRACE coalition"
  }
];
