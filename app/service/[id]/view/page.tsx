import ServiceViewer from '@/components/ServiceViewer';

export default async function ServiceViewPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <ServiceViewer serviceId={id} />;
}
