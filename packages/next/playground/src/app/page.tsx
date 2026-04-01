import { useTranslations } from 'next-intl'

export default function Home() {
  const t = useTranslations()

  return (
    <div>
      <h1>{t('Bienvenido a auto-i18n')}</h1>
      <p>{t('Este es un playground para probar traducciones automáticas')}</p>
    </div>
  )
}
