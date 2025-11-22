import ServiceEditor from '@/components/ServiceEditor';

export default async function ServiceEditPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <ServiceEditor serviceId={id} />;
}
