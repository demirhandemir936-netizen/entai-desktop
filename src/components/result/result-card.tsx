import { Card } from "@/components/ui/card";
import { SearchResult } from "@/types/search";

interface ResultCardProps {
  result: SearchResult;
}

function SectionList({
  items,
  title
}: {
  items?: string[];
  title: string;
}): React.JSX.Element | null {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div>
      <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
        {title}
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={`${title}-${item}`}
            className="rounded-2xl bg-[var(--panel-soft)] px-4 py-3 text-sm leading-6 text-[var(--foreground)]"
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ResultCard({ result }: ResultCardProps): React.JSX.Element {
  return (
    <Card className="max-w-3xl overflow-hidden">
      <div className="border-b border-[var(--border)] px-5 py-4">
        <div className="text-xs uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          ENTAI
        </div>
        <h2 className="mt-2 text-xl font-semibold text-[var(--foreground)]">
          {result.title}
        </h2>
      </div>

      <div className="space-y-6 px-5 py-5">
        <div>
          <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
            Overview
          </div>
          <p className="text-sm leading-7 text-[var(--foreground)]">{result.overview}</p>
        </div>

        <SectionList items={result.keyFacts} title="Key facts" />
        <SectionList items={result.relatedDiseases} title="Related diseases" />
        <SectionList items={result.symptoms} title="Symptoms / presentations" />
        <SectionList items={result.causes} title="Causes / associations" />
        <SectionList items={result.differentialDiagnosis} title="Differential diagnosis" />
        <SectionList items={result.diagnosisCriteria} title="Diagnosis criteria" />
        <SectionList items={result.diagnosticEvaluation} title="Diagnostic evaluation" />
        <SectionList items={result.ctFindings} title="CT findings" />
        <SectionList items={result.mriFindings} title="MRI findings" />
        <SectionList items={result.treatment} title="Treatment" />
        <SectionList items={result.redFlags} title="Red flags" />

        {result.visualResources.length > 0 ? (
          <div>
            <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
              Visual resources
            </div>
            <div className="flex flex-wrap gap-2">
              {result.visualResources.map((resource) => (
                <a
                  key={resource.url}
                  className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--foreground)] transition-colors hover:bg-[var(--panel-soft)]"
                  href={resource.url}
                  rel="noreferrer"
                  target="_blank"
                  title={resource.description}
                >
                  {resource.title}
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {result.imageUrls.length > 0 ? (
          <div>
            <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
              Images
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {result.imageUrls.slice(0, 4).map((imageUrl) => (
                <img
                  key={imageUrl}
                  alt={result.title}
                  className="max-h-64 w-full rounded-2xl border border-[var(--border)] object-cover"
                  src={imageUrl}
                />
              ))}
            </div>
          </div>
        ) : null}

        {result.patientSources.length > 0 ? (
          <div>
            <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
              Patient-friendly sources
            </div>
            <div className="space-y-2">
              {result.patientSources.map((source) => (
                <a
                  key={source.url}
                  className="block rounded-2xl border border-[var(--border)] p-4 transition-colors hover:bg-[var(--panel-soft)]"
                  href={source.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  <div className="text-sm font-medium text-[var(--foreground)]">
                    {source.title}
                  </div>
                  {source.description ? (
                    <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                      {source.description}
                    </div>
                  ) : null}
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {result.academicSources.length > 0 ? (
          <div>
            <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
              Academic sources
            </div>
            <div className="space-y-2">
              {result.academicSources.map((source) => (
                <a
                  key={source.url}
                  className="block rounded-2xl border border-[var(--border)] p-4 transition-colors hover:bg-[var(--panel-soft)]"
                  href={source.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  <div className="text-sm font-medium text-[var(--foreground)]">
                    {source.title}
                  </div>
                  {source.description ? (
                    <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                      {source.description}
                    </div>
                  ) : null}
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {result.generalSources.length > 0 ? (
          <div>
            <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[var(--muted-foreground)]">
              General sources
            </div>
            <div className="space-y-2">
              {result.generalSources.map((source) => (
                <a
                  key={source.url}
                  className="block rounded-2xl border border-[var(--border)] p-4 transition-colors hover:bg-[var(--panel-soft)]"
                  href={source.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  <div className="text-sm font-medium text-[var(--foreground)]">
                    {source.title}
                  </div>
                  {source.description ? (
                    <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                      {source.description}
                    </div>
                  ) : null}
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {result.safetyNote ? (
          <div className="rounded-2xl border border-amber-300/40 bg-amber-50/80 p-4 text-sm leading-6 text-amber-950">
            <div className="font-medium text-amber-900">Safety note</div>
            <p className="mt-2">{result.safetyNote}</p>
          </div>
        ) : null}

        <div className="text-xs leading-5 text-[var(--muted-foreground)]">
          {result.limitationsNote}
        </div>
      </div>
    </Card>
  );
}
