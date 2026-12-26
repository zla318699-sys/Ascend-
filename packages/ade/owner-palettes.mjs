// Owner-provided reference values, in image order. No image assets are reproduced.
import { mix, luminance, hexToOklch, atLightness } from './color.mjs';

export const ownerPalettes = [
  {
    "file": "1000366531.jpg",
    "id": "antique-ultrasonic",
    "en": "Antique Ultrasonic",
    "ar": "عتّيق وأزرق نابض",
    "colors": [
      {
        "name": "Antique White",
        "hex": "#F8E6D2"
      },
      {
        "name": "Soft Fawn",
        "hex": "#D1B17C"
      },
      {
        "name": "Ultrasonic Blue",
        "hex": "#0C10E3"
      }
    ],
    "base": "cream-fur"
  },
  {
    "file": "1000366530.jpg",
    "id": "petal-berry",
    "en": "Petal Berry",
    "ar": "بتلات التوت",
    "colors": [
      {
        "name": "Petal Frost",
        "hex": "#FEDDE8"
      },
      {
        "name": "Autumn Leaf",
        "hex": "#E47130"
      },
      {
        "name": "Berry Blush",
        "hex": "#974472"
      }
    ],
    "base": "snow-white"
  },
  {
    "file": "1000366532.jpg",
    "id": "almond-plum",
    "en": "Almond Plum",
    "ar": "لوز وبرقوق",
    "colors": [
      {
        "name": "Almond Light",
        "hex": "#EBD3BB"
      },
      {
        "name": "Plum Wine",
        "hex": "#49252F"
      },
      {
        "name": "Carbon Power",
        "hex": "#101211"
      }
    ],
    "base": "coffee-brown"
  },
  {
    "file": "1000366522.jpg",
    "id": "tea-bubblegum",
    "en": "Tea Bubblegum",
    "ar": "شاي ووردي منعش",
    "colors": [
      {
        "name": "Tea Green",
        "hex": "#C2F0C2"
      },
      {
        "name": "Light Blue",
        "hex": "#A9D6E5"
      },
      {
        "name": "Bubblegum Pink",
        "hex": "#FF5F8F"
      }
    ],
    "base": "sage-whiskers"
  },
  {
    "file": "1000366521.jpg",
    "id": "mint-indigo",
    "en": "Mint Indigo",
    "ar": "نعناع ونيلي",
    "colors": [
      {
        "name": "White Smoke",
        "hex": "#F5F5F5"
      },
      {
        "name": "Frosted Mint",
        "hex": "#DBFFE3"
      },
      {
        "name": "Electric Indigo",
        "hex": "#6200EA"
      }
    ],
    "base": "snow-white"
  },
  {
    "file": "1000366520.jpg",
    "id": "lemon-charcoal",
    "en": "Lemon Charcoal",
    "ar": "ليمون وفحم",
    "colors": [
      {
        "name": "Soft Beige",
        "hex": "#F1EEE7"
      },
      {
        "name": "Lemon Chartreuse",
        "hex": "#CFDC66"
      },
      {
        "name": "Charcoal Black",
        "hex": "#272B2E"
      }
    ],
    "base": "sage-whiskers"
  },
  {
    "file": "1000366523.jpg",
    "id": "cream-punch",
    "en": "Cream Punch",
    "ar": "كريمي وأحمر",
    "colors": [
      {
        "name": "Cream",
        "hex": "#FFFECD"
      },
      {
        "name": "Muted Olive",
        "hex": "#B0BC68"
      },
      {
        "name": "Punch Red",
        "hex": "#EB313F"
      }
    ],
    "base": "sage-whiskers"
  },
  {
    "file": "1000366516.jpg",
    "id": "heather-ice",
    "en": "Heather Ice",
    "ar": "خلنج وجليد",
    "colors": [
      {
        "name": "Heather",
        "hex": "#9371A4"
      },
      {
        "name": "Ice Blue (printed)",
        "hex": "#F9E49B"
      }
    ],
    "base": "snow-white",
    "note": "Ice Blue printed #F9E49B conflicts with visible pale blue; preserve printed value, add sampled visible blue as derived.",
    "sampled": "#ECF3F9"
  },
  {
    "file": "1000366515.jpg",
    "id": "pistachio-beige",
    "en": "Pistachio Beige",
    "ar": "فستق وبيج",
    "colors": [
      {
        "name": "Pistachio",
        "hex": "#685514"
      },
      {
        "name": "Beige",
        "hex": "#C8AD86"
      }
    ],
    "base": "sage-whiskers"
  },
  {
    "file": "1000366505.jpg",
    "id": "tomato-grape",
    "en": "Tomato Grape",
    "ar": "طماطم وعنب",
    "colors": [
      {
        "name": "Tomato",
        "hex": "#F37B5E"
      },
      {
        "name": "Grape",
        "hex": "#511827"
      }
    ],
    "base": "coffee-brown"
  },
  {
    "file": "1000366506.jpg",
    "id": "grape-beige",
    "en": "Grape Beige",
    "ar": "عنب وبيج",
    "colors": [
      {
        "name": "Grape",
        "hex": "#65172E"
      },
      {
        "name": "Beige",
        "hex": "#C8AD86"
      }
    ],
    "base": "cream-fur"
  },
  {
    "file": "1000366504.jpg",
    "id": "ruby-lavender",
    "en": "Ruby Lavender",
    "ar": "ياقوت ولافندر",
    "colors": [
      {
        "name": "Ruby",
        "hex": "#631F31"
      },
      {
        "name": "Lavender",
        "hex": "#CFBFCE"
      }
    ],
    "base": "snow-white"
  },
  {
    "file": "1000366500.jpg",
    "id": "eclipse-honey",
    "en": "Eclipse Honey",
    "ar": "كسوف وعسل",
    "colors": [
      {
        "name": "Eclipse Blue",
        "hex": "#213555"
      },
      {
        "name": "Denim Blue",
        "hex": "#4F709C"
      },
      {
        "name": "Desert Honey",
        "hex": "#E5D283"
      }
    ],
    "base": "ocean-granite"
  },
  {
    "file": "1000366499.jpg",
    "id": "river-jade",
    "en": "River Jade",
    "ar": "يشم النهر",
    "colors": [
      {
        "name": "Natural Canvas",
        "hex": "#F6F1DE"
      },
      {
        "name": "Indigo Stone",
        "hex": "#3E3F5B"
      },
      {
        "name": "River Jade",
        "hex": "#8AB2A6"
      }
    ],
    "base": "sage-whiskers"
  },
  {
    "file": "1000366491.jpg",
    "id": "desert-teal",
    "en": "Desert Teal",
    "ar": "صحراء وفيروز",
    "colors": [
      {
        "name": "Desert Glow",
        "hex": "#E76F51"
      },
      {
        "name": "Vanilla Canvas",
        "hex": "#FDF0D5"
      },
      {
        "name": "Tropical Teal",
        "hex": "#249D8F"
      }
    ],
    "base": "kitten-caramel"
  },
  {
    "file": "1000366490.jpg",
    "id": "champagne-rose",
    "en": "Champagne Rose",
    "ar": "ورد وشمبانيا",
    "colors": [
      {
        "name": "Honey Apricot",
        "hex": "#F4BF96"
      },
      {
        "name": "Champagne Mist",
        "hex": "#FCF5ED"
      },
      {
        "name": "Dusty Rose",
        "hex": "#CE5A67"
      }
    ],
    "base": "snow-white"
  },
  {
    "file": "1000366489.jpg",
    "id": "riviera-sunburst",
    "en": "Riviera Sunburst",
    "ar": "ريفييرا وشمس",
    "colors": [
      {
        "name": "Sunburst Gold",
        "hex": "#FFB400"
      },
      {
        "name": "Moon Cream",
        "hex": "#FFFBE0"
      },
      {
        "name": "Riviera Blue",
        "hex": "#2994B2"
      }
    ],
    "base": "ocean-granite"
  },
  {
    "file": "1000366485.jpg",
    "id": "coffee-slate",
    "en": "Coffee Slate",
    "ar": "قهوة وحجر رمادي",
    "colors": [
      {
        "name": "Coffee Bark",
        "hex": "#452829"
      },
      {
        "name": "Smoke Slate",
        "hex": "#57595B"
      },
      {
        "name": "Desert Cream",
        "hex": "#E8D1C5"
      }
    ],
    "base": "coffee-brown"
  },
  {
    "file": "1000366479.jpg",
    "id": "burnt-gold",
    "en": "Burnt Gold",
    "ar": "ذهبي ونحاسي",
    "colors": [
      {
        "name": "Burnt Orange",
        "hex": "#B85C32"
      },
      {
        "name": "Golden Tan",
        "hex": "#E6A65D"
      },
      {
        "name": "Cocoa Brown",
        "hex": "#5A3024"
      }
    ],
    "base": "kitten-caramel"
  },
  {
    "file": "1000366478.jpg",
    "id": "rust-biscuit",
    "en": "Rust Biscuit",
    "ar": "بسكويت وصدأ",
    "colors": [
      {
        "name": "Coffee Brown",
        "hex": "#3B302A"
      },
      {
        "name": "Biscuit Cream",
        "hex": "#D9C3A5"
      },
      {
        "name": "Rust Orange",
        "hex": "#B85C38"
      }
    ],
    "base": "coffee-brown"
  },
  {
    "file": "1000366480.jpg",
    "id": "cocoa-biscuit",
    "en": "Cocoa Biscuit",
    "ar": "كاكاو وبسكويت",
    "colors": [
      {
        "name": "Dark Cocoa",
        "hex": "#3A1F1A"
      },
      {
        "name": "Milk Chocolate",
        "hex": "#6B3E2E"
      },
      {
        "name": "Biscuit Cream",
        "hex": "#E8C9A8"
      }
    ],
    "base": "coffee-brown"
  },
  {
    "file": "1000366477.jpg",
    "id": "coffee-brown",
    "en": "Coffee Brown",
    "ar": "بن محمّص",
    "colors": [
      {
        "name": "Coffee Brown",
        "hex": "#80513A"
      },
      {
        "name": "Biscuit",
        "hex": "#D8B28F"
      },
      {
        "name": "Dark Chocolate",
        "hex": "#3B211A"
      }
    ],
    "base": "coffee-brown",
    "existing": true
  },
  {
    "file": "1000366465.jpg",
    "id": "sunwashed-estate",
    "en": "Sunwashed Estate",
    "ar": "ورق مشمس وبنفسجي",
    "colors": [
      {
        "name": "Sunwashed Paper",
        "hex": "#F5EDCE"
      },
      {
        "name": "Blue Horizon",
        "hex": "#72AFCC"
      },
      {
        "name": "Purple Estate",
        "hex": "#58287F"
      }
    ],
    "base": "ocean-granite"
  },
  {
    "file": "1000366467.jpg",
    "id": "galaxy-pearl",
    "en": "Galaxy Pearl",
    "ar": "مجرة ولؤلؤ",
    "colors": [
      {
        "name": "Galaxy Blue",
        "hex": "#2A2F4F"
      },
      {
        "name": "Iris Purple",
        "hex": "#917FB3"
      },
      {
        "name": "Pearl Pink",
        "hex": "#FDE2F3"
      }
    ],
    "base": "snow-white"
  },
  {
    "file": "1000366468.jpg",
    "id": "indigo-lavender",
    "en": "Indigo Lavender",
    "ar": "نيلي ولافندر",
    "colors": [
      {
        "name": "Indigo Violet",
        "hex": "#55449F"
      },
      {
        "name": "Soft Purple",
        "hex": "#9B67C8"
      },
      {
        "name": "Pink Lavender",
        "hex": "#E69BD1"
      }
    ],
    "base": "snow-white"
  },
  {
    "file": "1000366466.jpg",
    "id": "orchid-sunset",
    "en": "Orchid Sunset",
    "ar": "أوركيد وغروب",
    "colors": [
      {
        "name": "Violet",
        "hex": "#7356C9"
      },
      {
        "name": "Orchid",
        "hex": "#D47AC8"
      },
      {
        "name": "Sunset Pink",
        "hex": "#F5A1C4"
      }
    ],
    "base": "snow-white"
  },
  {
    "file": "1000366460.jpg",
    "id": "mulberry-garden",
    "en": "Mulberry Garden",
    "ar": "حديقة التوت",
    "colors": [
      {
        "name": "Mulberry Violet",
        "hex": "#744577"
      },
      {
        "name": "Lemon Linen",
        "hex": "#F0E9B6"
      },
      {
        "name": "Garden Moss",
        "hex": "#ACCFA3"
      },
      {
        "name": "Mint Lagoon",
        "hex": "#84C5B1"
      }
    ],
    "base": "sage-whiskers"
  },
  {
    "file": "1000366459.jpg",
    "id": "cotton-ocean",
    "en": "Cotton Ocean",
    "ar": "قطن ومحيط",
    "colors": [
      {
        "name": "Cotton Candy",
        "hex": "#FFCFEF"
      },
      {
        "name": "Tropical Teal",
        "hex": "#0A97B0"
      },
      {
        "name": "Ocean Blue",
        "hex": "#0A5EB0"
      },
      {
        "name": "Charcoal Ink",
        "hex": "#2A3335"
      }
    ],
    "base": "ocean-granite"
  },
  {
    "file": "1000366452.jpg",
    "id": "vivid-ink",
    "en": "Vivid Ink",
    "ar": "برتقالي وحبر",
    "colors": [
      {
        "name": "Vivid Orange",
        "hex": "#FE7743"
      },
      {
        "name": "Warm Off-White",
        "hex": "#EFEEEA"
      },
      {
        "name": "Deep Blue-Gray",
        "hex": "#273F4F"
      },
      {
        "name": "Near Black",
        "hex": "#161616"
      }
    ],
    "base": "ocean-granite"
  },
  {
    "file": "1000366451.jpg",
    "id": "sea-wisteria",
    "en": "Sea Wisteria",
    "ar": "بحر وويستريا",
    "colors": [
      {
        "name": "Eclipse Blue",
        "hex": "#213C51"
      },
      {
        "name": "Sea Mist",
        "hex": "#6594B1"
      },
      {
        "name": "Wisteria Pink",
        "hex": "#DDAED3"
      },
      {
        "name": "Silver Cloud",
        "hex": "#EEEEEE"
      }
    ],
    "base": "ocean-granite"
  },
  {
    "file": "1000366385.jpg",
    "id": "midnight-platinum",
    "en": "Midnight Platinum",
    "ar": "بلاتين منتصف الليل",
    "colors": [
      {
        "name": "Midnight Navy",
        "hex": "#050A18"
      },
      {
        "name": "Royal Navy",
        "hex": "#12284B"
      },
      {
        "name": "Platinum Silver",
        "hex": "#94A3B8"
      },
      {
        "name": "Ice White",
        "hex": "#F1F5F9"
      }
    ],
    "base": "ocean-granite"
  },
  {
    "file": "1000366450.jpg",
    "id": "forest-pearl",
    "en": "Forest Pearl",
    "ar": "غابة ولؤلؤ",
    "colors": [
      {
        "name": "Deep Forest Green",
        "hex": "#1D4533"
      },
      {
        "name": "Pearl Cream",
        "hex": "#F7EAE0"
      },
      {
        "name": "Peach Linen",
        "hex": "#F9D2BA"
      },
      {
        "name": "Cocoa Bark",
        "hex": "#5E3122"
      }
    ],
    "base": "sage-whiskers"
  },
  {
    "file": "1000366438.jpg",
    "id": "ink-blaze",
    "en": "Ink Blaze",
    "ar": "حبر وبرتقالي ناري",
    "colors": [
      {
        "name": "Ink Noir",
        "hex": "#1E1E1E"
      },
      {
        "name": "Blaze Orange",
        "hex": "#E95C2B"
      }
    ],
    "base": "coffee-brown"
  }
];

// The existing six rooms retain their original plants/materials and artwork.
// New colour identities are distinct, use existing local artwork as a fallback,
// and derive readable semantic colours rather than repeating low-contrast poster text.
export function ownerThemes(originals) {
  return ownerPalettes.filter(p=>!p.existing).map(p=>{
    const original=originals.find(t=>t.id===p.base);
    if(!original) throw new Error('Missing original room '+p.base);
    const reference=p.colors.map(c=>c.hex);
    const visual=p.sampled ? reference.map((c,i)=>i===1?p.sampled:c) : reference;
    const sorted=[...visual].sort((a,b)=>luminance(a)-luminance(b));
    const darkest=sorted[0],lightest=sorted.at(-1);
    const vivid=[...visual].sort((a,b)=>hexToOklch(b).c-hexToOklch(a).c)[0];
    const middle=visual.find(c=>c!==darkest && c!==lightest && c!==vivid)??visual.find(c=>c!==darkest && c!==lightest)??vivid;
    const bg=luminance(lightest)>.65?lightest:mix(lightest,'#FFFFFF',.84);
    const lightInk=mix(darkest,'#000000',.66);
    const surface=mix(bg,'#FFFFFF',.55);
    const feature=luminance(darkest)<.12?darkest:atLightness(darkest,.29);
    const darkBg=luminance(darkest)<.025?darkest:atLightness(darkest,.18,.7);
    const darkSurface=atLightness(darkest,.23,.65);
    const darkFeature=atLightness(darkest,.31,.8);
    const darkInk=mix(lightest,'#FFFFFF',.88);
    // Reference colours remain literal in swatches. Semantic variants are computed
    // by the existing ADE contrast gates, and all 9 styles are generated.
    return {...original,id:p.id,name:{ar:p.ar,en:p.en},
      mood:{ar:'هوية لونية من اختياراتك',en:'A colour identity from your selections'},
      reference,displayReference:visual,assetRoom:original.id,
      light:{...original.light,bg,surface,ink:lightInk,primary:vivid,secondary:middle,accent:visual[visual.length-1],
        feature,featureInk:'#FFFFFF',featureAction:lightest,navBg:mix(bg,lightInk,.045)},
      dark:{...original.dark,bg:darkBg,surface:darkSurface,ink:darkInk,primary:lightest,secondary:middle,accent:vivid,
        feature:darkFeature,featureInk:'#FFFFFF',featureAction:lightest,navBg:atLightness(darkest,.14,.65)},
      charts:[...visual,...original.charts].slice(0,6),
    };
  });
}
