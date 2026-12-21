import { CorporateShell, Contact } from '../corporate/Corporate'
import { publicMetadata } from '../corporate/seo'
export const metadata=publicMetadata('/contacto-profesional','Contacto y asesoría minera','Solicita atención profesional en constitución, remates, protección de activos, planos y estudios mineros.')
export default function Page(){return <CorporateShell><div className="corp-wrap corp-inner"><header className="corp-intro"><h1>Atención profesional minera</h1><p>Constitución de concesiones, evaluación de remates, protección de activos y preparación de documentación técnica. Revisaremos el alcance de tu necesidad antes de acordar un servicio.</p></header><Contact/></div></CorporateShell>}
