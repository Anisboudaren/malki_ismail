import { phoneLinks } from "@/lib/phone";
import { Phone, WhatsApp } from "@/app/components/ui/Icons";
import { btnGhost } from "@/app/components/dashboard/ui";

export function OrderContactButtons({
  name,
  whatsapp,
  courseTitle,
}: {
  name: string;
  whatsapp: string;
  courseTitle: string;
}) {
  const links = phoneLinks(whatsapp);
  if (!links.tel && !links.whatsapp) {
    return <p className="font-body text-xs text-cream-faint">Pas de numéro</p>;
  }
  const text = encodeURIComponent(
    `Bonjour ${name}, je vous contacte au sujet de votre inscription à « ${courseTitle} ».`,
  );
  return (
    <div className="flex flex-wrap gap-2">
      {links.tel ? (
        <a href={links.tel} className={btnGhost}>
          <Phone className="me-1.5 h-4 w-4" />
          Appeler
        </a>
      ) : null}
      {links.whatsapp ? (
        <a
          href={`${links.whatsapp}?text=${text}`}
          target="_blank"
          rel="noreferrer"
          className={btnGhost}
        >
          <WhatsApp className="me-1.5 h-4 w-4" />
          WhatsApp
        </a>
      ) : null}
    </div>
  );
}
