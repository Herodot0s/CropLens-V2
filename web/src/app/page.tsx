import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, History, ShieldAlert, Sparkles, Leaf, Cpu, BookOpen } from "lucide-react";

export default function HomePage() {
  return (
    <div className="container py-8 max-w-5xl">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-900 px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16 mb-10">
        <div className="relative z-10 max-w-2xl space-y-4">
          <Badge className="bg-emerald-500/20 text-emerald-200 border-emerald-400/30 backdrop-blur-sm">
            Quezon City University &bull; Urban Farming Initiative
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl text-white">
            AI Foliar Disease Diagnosis for Campus Crops
          </h1>
          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
            Diagnose leaf diseases and pest damage in campus-grown <strong>Tomato</strong>, <strong>Eggplant</strong>, and <strong>Okra</strong> with DINOv3 vision intelligence. Get immediate Top-3 differential predictions and actionable Philippine IPM remediation guidelines.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/scan">
              <Button size="lg" className="bg-white text-emerald-900 hover:bg-emerald-50 shadow-md font-semibold gap-2">
                <Camera className="h-5 w-5 text-emerald-700" />
                Start Leaf Scan
              </Button>
            </Link>
            <Link href="/history">
              <Button size="lg" variant="outline" className="border-emerald-300/40 text-white hover:bg-emerald-600/30 font-medium gap-2">
                <History className="h-5 w-5" />
                Scan History
              </Button>
            </Link>
          </div>
        </div>

        {/* Decorative Leaf Overlay */}
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <Leaf className="w-96 h-96 text-white" />
        </div>
      </section>

      {/* Target Crops Grid */}
      <div className="mb-10">
        <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
          <Leaf className="h-5 w-5 text-primary" /> Supported Urban Crops
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-emerald-100 bg-white/80 hover:shadow-md transition-shadow">
            <CardHeader className="p-4 pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg text-emerald-900">Kamatis (Tomato)</CardTitle>
                <Badge variant="secondary">Solanaceae</Badge>
              </div>
              <CardDescription className="text-xs">Solanum lycopersicum</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-1 text-xs text-muted-foreground">
              Diagnoses: Bacterial Spot, Early & Late Blight, Septoria Leaf Spot, Yellow Leaf Curl Virus, Mosaic Virus, Fusarium Wilt, Two-Spotted Spider Mite.
            </CardContent>
          </Card>

          <Card className="border-emerald-100 bg-white/80 hover:shadow-md transition-shadow">
            <CardHeader className="p-4 pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg text-emerald-900">Talong (Eggplant)</CardTitle>
                <Badge variant="secondary">Solanaceae</Badge>
              </div>
              <CardDescription className="text-xs">Solanum melongena</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-1 text-xs text-muted-foreground">
              Diagnoses: Aphids, Cercospora Leaf Spot, Flea Beetles, Bacterial Wilt, Phytophthora Blight, Tobacco Mosaic Virus, White Mold.
            </CardContent>
          </Card>

          <Card className="border-emerald-100 bg-white/80 hover:shadow-md transition-shadow">
            <CardHeader className="p-4 pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg text-emerald-900">Okra (Lady&apos;s Finger)</CardTitle>
                <Badge variant="secondary">Malvaceae</Badge>
              </div>
              <CardDescription className="text-xs">Abelmoschus esculentus</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-1 text-xs text-muted-foreground">
              Diagnoses: Cercospora Leaf Spot, Leaf Curl Virus, Powdery Mildew, Spider Mites, Yellow Vein Mosaic Virus.
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Feature Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-2">
              <Sparkles className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Top-3 Differential Diagnosis</CardTitle>
            <CardDescription className="text-xs">
              Displays the primary pathology alongside the two closest alternative conditions with calibrated confidence percentages.
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="h-10 w-10 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center mb-2">
              <BookOpen className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">3-Tier Remediation Protocol</CardTitle>
            <CardDescription className="text-xs">
              Interactive Philippine IPM remedies covering Cultural management, Organic/biological solutions, and DA-registered Chemical controls.
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center mb-2">
              <Cpu className="h-5 w-5" />
            </div>
            <CardTitle className="text-base">Hierarchical Taxonomic Gating</CardTitle>
            <CardDescription className="text-xs">
              Pre-selecting the crop conditions inference strictly to that species, guaranteeing 0% cross-species confusion between crops.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
