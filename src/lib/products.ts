export type Product = {
  slug: string;
  name: string;
  category: string;
  framework: string;
  price: number;
  rating: string;
  sales: string;
  label?: string;
  colors: [string, string];
  icon: string;
  description: string;
  image: string;
};

export const products: Product[] = [
  { slug: "vortex-inventory", name: "Vortex Inventory", category: "Sistemas", framework: "QBCore · Qbox", price: 24.99, rating: "4.9", sales: "1.2k", label: "MÁS VENDIDO", colors: ["#5729c5", "#a579ff"], icon: "▦", image: "/images/inventory-art.svg", description: "Inventario modular con interfaz rápida, crafting y compatibilidad avanzada." },
  { slug: "pulse-dispatch", name: "Pulse Dispatch", category: "Policía", framework: "QBCore · ESX", price: 19.99, rating: "4.8", sales: "860", label: "POPULAR", colors: ["#173e83", "#6b9cff"], icon: "⌁", image: "/images/dispatch-art.svg", description: "Central de comunicaciones con alertas en tiempo real y flujo de trabajo policial." },
  { slug: "medic-core", name: "Medic Core", category: "Médico", framework: "Qbox · ESX", price: 17.99, rating: "4.9", sales: "642", colors: ["#145749", "#69d9ad"], icon: "+", image: "/images/medic-art.svg", description: "Sistema médico completo con estados, tratamientos y herramientas para EMS." },
  { slug: "nexus-garage", name: "Nexus Garage", category: "Vehículos", framework: "Standalone", price: 14.99, rating: "4.7", sales: "519", label: "NUEVO", colors: ["#714318", "#e3a658"], icon: "⌑", image: "/images/garage-art.svg", description: "Garajes configurables, impound y gestión de vehículos de jugador." },
];
