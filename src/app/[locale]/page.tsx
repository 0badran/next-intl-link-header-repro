import {LocaleHome} from './locale-home';

export default async function Page({params}: PageProps<'/[locale]'>) {
  const {locale} = await params;
  return <LocaleHome locale={locale} />;
}
