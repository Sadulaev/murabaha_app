import { AnimatedText } from "../AnimatedText";
import styles from "./ContactsSection.module.css";

type ContactsSectionProps = {
  active: boolean;
  onReset: () => void;
};

const ADDRESS = "г. Грозный, Орзамиева 12, Бизнес-центр 777";
const CALL_PHONE = "+79280137755";

const contactCards = [
  {
    title: "Адрес",
    value: ADDRESS,
    href: `https://maps.yandex.ru/?text=${encodeURIComponent(ADDRESS)}`,
  },
];

export function ContactsSection({ active, onReset }: ContactsSectionProps) {
  return (
    <div className={styles.section}>
      <div className={styles.shell}>
        <div className={styles.copyColumn}>
          <AnimatedText as="span" active={active} delay={0} className={styles.eyebrow}>
            Контакты
          </AnimatedText>

          <AnimatedText as="h2" active={active} delay={80} className={styles.title}>
            Всегда на связи. Отвечаем в течении нескольких минут.
          </AnimatedText>

          <AnimatedText as="p" active={active} delay={160} className={styles.description}>
            Можно сразу позвонить, написать в WhatsApp или прийти по адресу. Подскажем по документам,
            взносу и поручителям.
          </AnimatedText>
        </div>

        <div className={styles.cardsColumn}>
          <AnimatedText as="div" active={active} delay={200} className={styles.scheduleCard}>
            <span className={styles.scheduleLabel}>Режим работы</span>
            <div className={styles.scheduleRows}>
              <strong>Ежедневно 9:00 – 18:00</strong>
              <strong>Вс: выходной</strong>
            </div>
          </AnimatedText>

          <AnimatedText as="div" active={active} delay={280} className={styles.actionRow}>
            <a href={`tel:${CALL_PHONE}`} className={styles.primaryButton}>
              Позвонить
            </a>
            <a href="https://wa.me/79288958095" target="_blank" rel="noreferrer" className={styles.whatsappButton}>
              WhatsApp
            </a>
          </AnimatedText>
          {contactCards.map((card, index) => (
            <AnimatedText
              key={card.title}
              as="a"
              active={active}
              delay={120 + index * 90}
              className={styles.contactCard}
              href={card.href}
              target={card.href.startsWith("http") ? "_blank" : undefined}
              rel={card.href.startsWith("http") ? "noreferrer" : undefined}
            >
              <span className={styles.cardLabel}>{card.title}</span>
              <strong className={styles.cardValue}>{card.value}</strong>
            </AnimatedText>
          ))}

          <AnimatedText as="button" active={active} delay={420} className={styles.resetButton} onClick={onReset}>
            Главная страница
          </AnimatedText>
        </div>
      </div>
    </div>
  );
}
