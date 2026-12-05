import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Text } from 'react-native';
import { Body, Card, Empty, ErrorNote, Loading, Screen } from '@/components/ui';
import { DRAWERS, type DrawerKey } from '@/components/vault/Drawers';
import { listVaultDocuments } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { day, watchName } from '@/lib/format';
import { fonts, colors } from '@/lib/theme';
import { useData } from '@/lib/useData';

/** One drawer: that kind of paperwork across every watch in the vault. */
export default function Drawer() {
  const member = useMember();
  const { type } = useLocalSearchParams<{ type: DrawerKey }>();
  const { data, error, loading, reload } = useData(() => listVaultDocuments(member.id), [member.id]);
  const label = DRAWERS.find((d) => d.key === type)?.label ?? 'Drawer';
  const docs = (data?.documents ?? []).filter((d) => d.type === type);
  const service = type === 'service_record' ? data?.service ?? [] : [];

  return (
    <Screen>
      <Stack.Screen options={{ title: label }} />
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && docs.length + service.length === 0 ? (
        <Empty title="This drawer is empty" body="Add paperwork from a watch's page, under Paperwork." />
      ) : null}
      {docs.map((d) => (
        <Card key={d.id} onPress={() => (d.url ? WebBrowser.openBrowserAsync(d.url) : router.push(`/watch/${d.watch.id}`))}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 17, color: colors.text }}>{watchName(d.watch)}</Text>
          <Body muted style={{ fontSize: 14 }}>
            {d.title || label}{d.warranty_expires_on ? ` · Warranty until ${day(d.warranty_expires_on)}` : ''}
          </Body>
        </Card>
      ))}
      {service.map((s) => (
        <Card key={s.id} onPress={() => router.push(`/watch/${s.watch.id}`)}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 17, color: colors.text }}>{watchName(s.watch)}</Text>
          <Body muted style={{ fontSize: 14 }}>{s.type[0].toUpperCase() + s.type.slice(1)} · {day(s.service_date)}{s.done_by_simmons ? ' · Simmons' : ''}</Body>
        </Card>
      ))}
    </Screen>
  );
}
