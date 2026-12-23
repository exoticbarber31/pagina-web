// 1) Config de tu proyecto Firebase
export const FIREBASE={apiKey:"AIzaSyCUVTL64sbvfmm71HGf7CBu8jLdYbh5-B0",authDomain:"exoticbarber.firebaseapp.com",projectId:"exoticbarber",storageBucket:"exoticbarber.firebasestorage.app",messagingSenderId:"88964559490",appId:"1:88964559490:web:d6b17d613e134cab7b3a9b"};
export const SHOP={name:"Exotic Barber",whatsapp:"573123423329",address:"Carrera 4 # 15DN-26"}; // whatsapp sin + ni espacios
export const RECAPTCHA_SITE_KEY="6Ld4jkouAAAAAOvUErzUWjuprikAFtth07w6zm1e"; // clave de sitio reCAPTCHA v3 (ver pasos de App Check)
export const CUTS_FOLDER_ID="1dJ-5qJeuCp_nuVIPRIbrovirl5rz5N2r"; // ID de la carpeta pública de Google Drive con los cortes
// Valores por defecto; Eduar los cambia desde el panel y quedan guardados en Firestore (config/shop)
export const DEFAULTS={duration:40,open:"09:30",close:"20:00",breakStart:"13:00",breakEnd:"13:30",
 closedDays:[],maxDays:15,minAdvanceMin:180,
 services:{corte:{name:"Corte",price:19000},barba:{name:"Corte + barba",price:24000}},
 barbers:[{id:"eduar",name:"Eduar",always:true}],extraDates:{},overrides:{}};
