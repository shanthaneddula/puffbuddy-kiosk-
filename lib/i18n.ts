/* Customer-screen language (D-017). English text is the key, so a missing
   Spanish line is a type error at t() and falls back to English in td().
   Admin screens stay in English. Spanish is a draft until a native
   speaker has reviewed it. */
export type Lang = "en" | "es";
/** Safari speech recognition locale per customer language. */
export const SPEECH_LOCALE: Record<Lang, string> = { en: "en-US", es: "es-MX" };

const ES = {
  // Welcome + age
  "Turn your iPad sideways": "Gira tu iPad de lado",
  "Designed for landscape. Rotate to continue.": "Diseñado para usarse en horizontal. Gíralo para continuar.",
  "Find your next favorite.": "Encuentra tu próximo favorito.",
  "Tap anywhere to explore {name}, 21 and older": "Toca para explorar {name}, solo mayores de 21",
  "WARNING: This product contains nicotine. Nicotine is an addictive chemical.": "ADVERTENCIA: Este producto contiene nicotina. La nicotina es una sustancia química adictiva.",
  "Tap to start": "Toca para empezar",
  "Please have your ID ready.": "Ten lista tu identificación.",
  "Have a pickup code?": "¿Tienes un código?",
  "Are you 21": "¿Tienes 21 años",
  "or older?": "o más?",
  "Yes, I’m 21 or older": "Sí, tengo 21 o más",
  "No, take me back": "No, regresar",
  // Search + voice
  "Search flavors, brands, strengths…": "Busca sabores, marcas, nicotina…",
  "Search flavors, brands, strengths": "Busca sabores, marcas o nicotina",
  "Clear search, back to browsing": "Borrar búsqueda y volver",
  "Clear search": "Borrar búsqueda",
  "Search by voice": "Buscar por voz",
  "Stop listening": "Dejar de escuchar",
  "Listening… say a flavor or brand": "Escuchando… di un sabor o marca",
  "I didn’t hear anything. Tap the mic and try again.": "No escuché nada. Toca el micrófono e intenta otra vez.",
  "Voice search isn’t available right now. Please type instead.": "La búsqueda por voz no está disponible. Escribe tu búsqueda.",
  "Voice search needs internet. Please type instead.": "La búsqueda por voz necesita internet. Escribe tu búsqueda.",
  "Cleared filters to show results.": "Se quitaron los filtros para mostrar resultados.",
  "Heard “{heard}” — showing {shown}.": "Escuché “{heard}” — mostrando {shown}.",
  "Showing matches for “{to}” — you typed “{from}”.": "Mostrando resultados de “{to}” — escribiste “{from}”.",
  // Filters
  "Filters": "Filtros", "Filters, {n} active": "Filtros, {n} activos",
  "Close filters": "Cerrar filtros", "Remove filter {name}": "Quitar filtro {name}",
  "Flavor": "Sabor", "Strength": "Nicotina", "Brand": "Marca", "Mood": "Gusto",
  "Active filters": "Filtros activos", "Clear all": "Borrar todo",
  "Show {n} flavor": "Ver {n} sabor", "Show {n} flavors": "Ver {n} sabores",
  // Discovery
  "What flavor are you": "¿Qué sabor", "in the mood for?": "se te antoja?",
  "Pick a": "Elige una", "brand": "marca",
  "Browse by mood or brand": "Explorar por gusto o marca",
  "Loading flavors…": "Cargando sabores…", "Card type": "Tipo de tarjeta",
  "Catalog unavailable": "Catálogo no disponible", "Please ask staff.": "Por favor pregunta al personal.",
  "{n} flavors": "{n} sabores", "{n} series": "{n} series",
  "{name} — Home, back to Mood and Brand": "{name} — Inicio, volver a Gusto y Marca",
  // Results
  "Flavor results": "Resultados", "{brand} series": "Series de {brand}",
  "No flavors match": "Ningún sabor coincide",
  "Check the spelling, or clear the search and filters to browse everything.": "Revisa la ortografía, o borra la búsqueda y los filtros para ver todo.",
  "Clear filters": "Borrar filtros",
  "Previous page": "Página anterior", "Next page": "Página siguiente",
  "{a}–{b} of {n}": "{a}–{b} de {n}",
  "Price: ask staff": "Precio: pregunta",
  "Price & stock: ask staff": "Precio/stock: pregunta",
  // Tiles + selection
  "Add": "Agregar", "Selected": "Seleccionado", "selected": "seleccionado",
  "Add {name} to selection": "Agregar {name} a tu selección",
  "Remove one {name}": "Quitar un {name}", "Add one more {name}": "Agregar otro {name}",
  "{name} quantity": "Cantidad de {name}", "{n} selected": "{n} seleccionados",
  "{name} strengths": "Opciones de {name}", "{name} variant": "Opción de {name}",
  "code {code}": "código {code}",
  "{name} added to your selection.": "{name} se agregó a tu selección.",
  "{name} removed from your selection.": "{name} se quitó de tu selección.",
  "Selection cleared.": "Selección borrada.", "Clear": "Borrar",
  "Review selection": "Revisar selección", "Review selection ({n})": "Revisar selección ({n})",
  // Local ads
  "Local favorite": "Favorito local", "Sample": "Ejemplo", "See more": "Ver más",
  "Scan to learn more": "Escanea para saber más", "Scan with your phone": "Escanea con tu teléfono",
  "QR code for {name}": "Código QR de {name}", "Close offer": "Cerrar anuncio",
  "Through {date}": "Hasta el {date}", "Sample ad. Not a real offer.": "Anuncio de ejemplo. No es una oferta real.",
  // Compare
  "Compare": "Comparar", "Compare ({n})": "Comparar ({n})",
  "Compare selected ({n})": "Comparar selección ({n})", "Compare — add 1 more": "Comparar — agrega 1 más",
  "{a} of {b}": "{a} de {b}",
  "Add {name} to compare": "Agregar {name} a comparar", "Remove {name} from compare": "Quitar {name} de comparar",
  "Compare holds {n} flavors — remove one to add another.": "Puedes comparar {n} sabores — quita uno para agregar otro.",
  "{name} added to compare.": "{name} se agregó a comparar.",
  "In compare ✓": "En comparación ✓", "Add to compare": "Agregar a comparar",
  "Remove from compare": "Quitar de comparar", "Compare flavors": "Comparar sabores",
  "Close compare": "Cerrar comparación",
  "Highlighted rows are where these differ.": "Las filas resaltadas muestran las diferencias.",
  // Product detail
  "Close product": "Cerrar producto", "Close": "Cerrar",
  "Puffs": "Inhalaciones", "Format": "Formato", "Series": "Serie", "Price": "Precio",
  "Stock": "Existencia", "Profile": "Perfil", "Battery": "Batería", "Liquid": "Líquido",
  "Sweetness": "Dulzor", "Coolness": "Frescura", "Sweet": "Dulce", "Ice": "Hielo",
  "{label} {n} of 3": "{label} {n} de 3",
  "Scores published by {brand}.": "Puntuación publicada por {brand}.",
  "Shelf {slot}": "Estante {slot}",
  "Selected for counter": "Listo para el mostrador",
  "Next: tap": "Sigue: toca",
  "in the tray, confirm, then show your pickup code at the counter.": "abajo, confirma y muestra tu código en el mostrador.",
  "Back to browsing": "Seguir viendo",
  // Detail showcase (mock layout, 2027-01-01)
  "Explore flavors": "Explorar sabores", "Browse by brand": "Ver por marca", "All brands": "Todas las marcas",
  "Search results": "Resultados", "Flavor categories": "Categorías de sabores",
  "Sweet & dessert": "Dulce y postre", "Mint & menthol": "Menta y mentol", "Hookah": "Hookah",
  "Devices": "Dispositivos", "Save {name} to My List": "Guardar {name} en Mi lista",
  "Remove {name} from My List": "Quitar {name} de Mi lista", "{name} removed from My List.": "{name} se quitó de Mi lista.",
  "All flavors": "Todos los sabores", "Add to my list": "Agregar a mi lista",
  "Max puffs": "Inhalaciones máx.", "Nicotine": "Nicotina", "Formula": "Fórmula",
  "Nixodine": "Nixodina", "Home": "Inicio", "My List": "Mi lista",
  "Previous flavor": "Sabor anterior", "Next flavor": "Siguiente sabor",
  "Other flavors in {series}": "Otros sabores de {series}", "Show {name}": "Ver {name}",
  "Kiosk navigation": "Navegación del kiosco",
  "Search flavors or brands": "Busca sabores o marcas",
  // Counter + pickup
  "Review your selection": "Revisa tu selección", "Close selection": "Cerrar selección",
  "Your pickup code": "Tu código",
  "Show this screen or code at the counter — staff will grab these for you. Code works on this kiosk for 2 hours if the screen resets (“Have a pickup code?”).":
    "Muestra esta pantalla o el código en el mostrador y te los traerán. El código funciona en este kiosco por 2 horas si la pantalla se reinicia (“¿Tienes un código?”).",
  "Check your flavors, then confirm to get a 4-digit pickup code to show at the counter.":
    "Revisa tus sabores y confirma para recibir un código de 4 dígitos para el mostrador.",
  "Remove {name}": "Quitar {name}", "Remove": "Quitar",
  "Your selection is empty. Add a flavor to get started.": "Tu selección está vacía. Agrega un sabor para empezar.",
  "Total": "Total", "known prices, {n} ask staff": "precios conocidos, {n} por preguntar",
  "Add another": "Agregar otro", "Confirm selection": "Confirmar selección",
  "Back to browse": "Seguir viendo", "Start over": "Empezar de nuevo",
  "Done — show at counter": "Listo — mostrar en el mostrador",
  "Enter your 4-digit code to restore your selection on this kiosk.": "Escribe tu código de 4 dígitos para recuperar tu selección en este kiosco.",
  "{n} digits entered": "{n} dígitos escritos",
  "Selection restored. Review it in your tray.": "Selección recuperada. Revísala abajo.",
  "That code didn't match a saved selection on this kiosk, or it expired.": "Ese código no coincide con una selección guardada en este kiosco, o ya venció.",
  // Idle
  "Still browsing?": "¿Sigues ahí?",
  "This screen resets in": "Esta pantalla se reinicia en", "second": "segundo", "seconds": "segundos",
  "Your pickup code can restore your selection.": "Tu código puede recuperar tu selección.",
  "Keep browsing": "Seguir viendo", "Dismiss message": "Cerrar mensaje",
  // Values from shared label helpers (td)
  "Ask staff": "Consultar", "ask staff": "pregunta al personal",
  "Ask staff for price": "Pregunta el precio",
  "In stock": "Disponible", "Low stock": "Quedan pocos", "Out of stock": "Agotado",
  "no nicotine": "sin nicotina",
  "Pod kit": "Kit con pod", "Nicotine: ask staff": "Nicotina: pregunta", "Replacement pod": "Pod de repuesto", "Disposable": "Desechable",
  "nicotine": "nicotina", "low nicotine": "baja nicotina", "hookah strength": "nivel hookah",
  "zero nicotine": "cero nicotina", "alternative formula": "fórmula alternativa", "DTL shisha style": "estilo shisha DTL",
  "Extra icy": "Muy helado", "Icy": "Helado", "Light": "Ligero", "No ice": "Sin hielo",
  "Fruity": "Frutal", "Fruit": "Frutal", "Candy/Sour": "Dulce/Ácido", "Mint/Menthol": "Menta/Mentol",
  "Slush/Beverage": "Granizado/Bebida", "Dessert/Cereal/Cream": "Postre/Cereal/Crema", "Tobacco": "Tabaco",
  "Shisha/Herbal": "Shisha/Herbal", "Clear flavor": "Sin sabor",
  "Devices/Accessories": "Dispositivos/Accesorios", "Batteries and devices": "Baterías y dispositivos", "Replacement batteries": "Baterías de repuesto",
  "Extra Icy": "Muy helado", "Maximum chill": "Máximo frío", "Freeze": "Congelado", "Cool hits": "Toque frío",
  "Bright & juicy": "Fresco y jugoso", "Berry": "Frutos rojos", "Mango": "Mango", "Peach": "Durazno",
  "Sweet & Dessert": "Dulce y postre", "Rich and cozy": "Rico y suave", "Cake": "Pastel", "Cream": "Crema", "Candy": "Caramelo",
  "Mint / Menthol": "Menta / Mentol", "Clean and cool": "Limpio y fresco", "Mint": "Menta", "Menthol": "Mentol", "Spearmint": "Hierbabuena",
  "Shisha style": "Estilo shisha",
  "Watermelon": "Sandía", "Blue Razz": "Frambuesa azul", "Strawberry": "Fresa",
} as const;
export type Msg = keyof typeof ES;
type Vars = Record<string, string | number>;

const fill = (s: string, vars?: Vars): string =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => k in vars ? String(vars[k]) : m) : s;

export const translate = (lang: Lang, msg: Msg, vars?: Vars): string =>
  fill(lang === "es" ? ES[msg] : msg, vars);

/** Translate a value built at runtime ("5% nicotine · Pod kit · 30k").
    Unknown parts (brands, series, numbers) are left as they are. */
export function translateValue(lang: Lang, value: string): string {
  if (lang === "en") return value;
  const known = ES as Record<string, string>;
  return known[value] ?? value.split(" · ").map((part) =>
    known[part] ?? part.replace(/% nicotine$/, "% nicotina")).join(" · ");
}
