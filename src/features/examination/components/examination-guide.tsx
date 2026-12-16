import { ChartPie, ImageUp, Pencil } from 'lucide-react'

const steps = [
  {
    title: 'Upload',
    description: 'Select the examination side and upload the required otoscopic images.',
    icon: ImageUp,
  },
  {
    title: 'Annotate',
    description: 'Outline the tympanic membrane and its perforations for each examined ear.',
    icon: Pencil,
  },
  {
    title: 'Measure',
    description:
      'Review measurements, record optional audiometry findings and export your results.',
    icon: ChartPie,
  },
]

export function ExaminationGuide() {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">How it works</h2>

      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => {
          const Icon = step.icon

          return (
            <div key={step.title} className="flex items-start gap-3 rounded-lg border bg-card p-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </div>

              <div className="min-w-0 space-y-1">
                <h3 className="text-sm font-semibold">
                  {index + 1}. {step.title}
                </h3>

                <p className="text-xs leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
