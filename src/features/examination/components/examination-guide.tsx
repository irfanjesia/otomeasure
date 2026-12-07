import { ChartPie, ImageUp, Pencil } from 'lucide-react'

const steps = [
  {
    title: 'Upload',
    description: 'Select an otoscopic image from your device.',
    icon: ImageUp,
  },
  {
    title: 'Annotate',
    description: 'Outline the tympanic membrane and perforation.',
    icon: Pencil,
  },
  {
    title: 'Measure',
    description: 'Review the calculated perforation percentage.',
    icon: ChartPie,
  },
]

export function ExaminationGuide() {
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">How it works</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        {steps.map((step, index) => {
          const Icon = step.icon

          return (
            <div key={step.title} className="space-y-3 rounded-lg border bg-card p-5">
              <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-semibold">
                  {index + 1}. {step.title}
                </h3>

                <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
