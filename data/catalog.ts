// Seed catalog (M1). Schema per docs/PRODUCT_SPEC.md product-details table.
// Specs not verified are null and render gracefully. profile_source marks drafts.
import type { ProductMediaCandidate } from "@/lib/product-media";
export type FlavorFamily = "Fruit"|"Candy/Sour"|"Mint/Menthol"|"Slush/Beverage"|"Dessert/Cereal/Cream"|"Tobacco"|"Shisha/Herbal"|"Clear"|"Devices/Accessories";
export interface Sku {
  id: string; brand: string; series: string; flavor_name: string;
  format: "one_piece"|"pod_kit"|"pod_refill"|"hookah_head"|"battery";
  draw_style: "MTL"|"DTL"|"MTL/DTL";
  nicotine_pct: number; liquid_ml: number|null; battery_mah: number|null;
  coil_ohm: number|null; max_puffs: number|null;
  flavor_family: FlavorFamily; secondary_note: string;
  cooling_level: 0|1|2|3; cooling_type: "none"|"ws23"|"mint_menthol"|"mixed";
  sweetness_level: 0|1|2|3; sourness_level: 0|1|2|3;
  profile_source: "official_brand"|"review_consensus"|"name_rule"|"staff_override";
  in_stock: boolean; shelf_slot: string|null; price: number|null; is_active: boolean;
  formula?: "nicotine"|"nixodine"; image_url?: string; card_image_url?: string;
  variant_id?: number | null;
  media_assets?: ProductMediaCandidate[];
  /** Real stock label from DB; null/undefined = unknown, never invent. */
  stock_label?: string | null;
}
type Seed = [string,string,string,number,number|null,FlavorFamily,string,0|1|2|3,Sku["cooling_type"],0|1|2|3,0|1|2|3,Partial<Sku>?];
const s = (a: Seed): Sku => ({
  id: `${a[0]}-${a[1]}-${a[2]}`.toLowerCase().replace(/[^a-z0-9]+/g,"-"),
  brand:a[0], series:a[1], flavor_name:a[2], nicotine_pct:a[3], max_puffs:a[4],
  flavor_family:a[5], secondary_note:a[6], cooling_level:a[7], cooling_type:a[8],
  sweetness_level:a[9], sourness_level:a[10],
  format:"one_piece", draw_style:"MTL", liquid_ml:null, battery_mah:null, coil_ohm:null,
  profile_source:"name_rule", in_stock:true, shelf_slot:null, price:null, is_active:true,
  ...(a[11]??{}),
});
export const catalog: Sku[] = [
  s(["Geek Bar","Pulse","Blue Razz Ice",5,15000,"Fruit","blue raspberry",2,"ws23",2,1,{image_url:"https://oss.geekbar.com/products/meloso-ultra/3/Blue%20Razz%20Ice.png"}]),
  s(["Geek Bar","Pulse","Miami Mint",5,15000,"Mint/Menthol","spearmint citrus",3,"mint_menthol",1,0,{image_url:"https://oss.geekbar.com/products/meloso-ultra/3/Miami%20Mint.png"}]),
  s(["Geek Bar","Pulse X","Berry Bliss",5,25000,"Fruit","mixed berry",1,"ws23",3,0]),
  s(["Geek Bar","Pulse X Zero","Miami Mint",0,25000,"Mint/Menthol","spearmint citrus",3,"mint_menthol",1,0]),
  s(["Geek Bar","Pulse Zero","Blue Razz Ice",0,15000,"Fruit","blue raspberry",2,"ws23",2,1]),
  s(["Lost Mary","MT15000 Turbo","Watermelon Ice",5,15000,"Fruit","watermelon",2,"ws23",2,0]),
  s(["Lost Mary","MT35000 Turbo","Strawberry Ice",5,35000,"Fruit","strawberry",2,"ws23",2,0]),
  s(["Lost Mary","MT35000 Turbo","Miami Mint",2,35000,"Mint/Menthol","mint citrus",3,"mint_menthol",1,0]),
  s(["Lost Mary","MO20000 Pro","Blue Razz Ice",5,20000,"Fruit","blue raspberry",2,"ws23",2,1]),
  s(["Foger","Switch Pro","Blue Razz Ice",5,30000,"Fruit","blue raspberry",2,"ws23",2,1,{format:"pod_kit"}]),
  s(["Foger","Switch Pro","Cool Mint",0,30000,"Mint/Menthol","mint",3,"mint_menthol",1,0,{format:"pod_refill"}]),
  s(["Foger","Bit 35K","Strawberry Kiwi",5,35000,"Fruit","strawberry kiwi",1,"ws23",2,1]),
  s(["Fifty Bar","20K White Series","Blue Razz Ice",5,20000,"Fruit","blue raspberry",2,"ws23",2,1]),
  s(["Fifty Bar","20K Black Series","Strawberry Cereal Donut",5,20000,"Dessert/Cereal/Cream","pastry",0,"none",3,0]),
  s(["Fifty Bar","20K Silver Series","Mint",2,20000,"Mint/Menthol","mint",3,"mint_menthol",1,0]),
  s(["Fifty Bar","Nixodine","Blue Razz Ice",5,null,"Fruit","blue raspberry",2,"ws23",2,1,{formula:"nixodine"}]),
  s(["Fifty Bar","Nixodine","Miami Mint",5,null,"Mint/Menthol","mint citrus",3,"mint_menthol",1,0,{formula:"nixodine"}]),
  s(["Starbuzz","50K E-Hose","Blue Mist",0.6,50000,"Shisha/Herbal","blueberry",1,"mint_menthol",2,0,{draw_style:"DTL"}]),
  s(["Starbuzz","50K E-Hose","Love 66",0.6,50000,"Shisha/Herbal","tropical fruit mint",2,"mint_menthol",2,0,{draw_style:"DTL"}]),
  s(["Olit","Hookalit 40K","Love 66",0.35,40000,"Shisha/Herbal","melon passionfruit",2,"mint_menthol",2,0,{draw_style:"MTL/DTL"}]),
  s(["Olit","Hookalit Pro 60K","Lady Killer",0.35,60000,"Shisha/Herbal","mango melon berry",2,"mint_menthol",2,0,{draw_style:"MTL/DTL"}]),
  s(["Olit","Hookalit Plus 100K","Peach Ice",0.35,100000,"Fruit","peach",2,"ws23",2,0,{draw_style:"MTL/DTL"}]),
  s(["Geek Bar","Pulse X","Sour Apple Ice",5,25000,"Candy/Sour","sour apple",2,"ws23",2,3]),
  s(["Lost Mary","MT15000 Turbo","Baja Splash",5,15000,"Slush/Beverage","citrus soda",2,"ws23",2,1]),
];
