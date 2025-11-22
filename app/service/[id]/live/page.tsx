import LiveDashboard from '@/components/LiveDashboard';

export default async function LivePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <LiveDashboard serviceId={id} />;
}
