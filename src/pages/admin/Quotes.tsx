import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { AlertTriangle, ArrowLeft, Mail, Phone, Calendar, MapPin, Users, DollarSign, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { describeSource, emailState, mailtoAddress, monthlyCounts, needsAttention, type SavedEnquiry } from "@/lib/enquiryList";

const statusColors: Record<string, string> = {
  new: "bg-accent/10 text-accent",
  contacted: "bg-blue-500/10 text-blue-400",
  quoted: "bg-amber-500/10 text-amber-400",
  confirmed: "bg-green-500/10 text-green-400",
  archived: "bg-muted text-muted-foreground",
};

/**
 * Every enquiry sent through the website form, newest first. The form saves
 * each one here before it emails it, so this list is the full record: an
 * enquiry whose email failed is still here, marked in red.
 */
export default function AdminQuotes() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: quotes, isLoading, error } = useQuery({
    queryKey: ["admin-quotes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quote_submissions")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as SavedEnquiry[];
    },
    // One more try, then say so: the default three tries leave "Loading..." up for about seven seconds.
    retry: 1,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("quote_submissions").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-quotes"] });
      queryClient.invalidateQueries({ queryKey: ["admin-enquiries-not-emailed"] });
      toast({ title: "Status updated" });
    },
    onError: () => toast({ title: "Could not update the status", variant: "destructive" }),
  });

  const now = Date.now();
  const months = monthlyCounts(quotes ?? []);
  const notEmailed = (quotes ?? []).filter((q) => needsAttention(q, now)).length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container py-8 max-w-5xl">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <Button variant="ghost" size="sm" asChild><Link to="/admin"><ArrowLeft className="h-4 w-4 mr-1" /> Back</Link></Button>
          <h1 className="text-2xl font-semibold">Website enquiries</h1>
          <span className="text-sm text-muted-foreground">({quotes?.length || 0} total)</span>
        </div>
        <p className="mb-6 text-sm text-muted-foreground">
          Every enquiry sent through the website form is saved here before it is emailed, so nothing is lost if an email fails.
        </p>

        {notEmailed > 0 && (
          <div className="mb-6 flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm" role="alert">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <p>
              <strong>{notEmailed} new {notEmailed === 1 ? "enquiry" : "enquiries"} may never have reached your inbox.</strong>{" "}
              {notEmailed === 1 ? "It is" : "They are"} marked "Email NOT sent" or "Email not confirmed" below. Check your inbox, reply from here if it is not there, then set {notEmailed === 1 ? "it" : "them"} to "contacted".
            </p>
          </div>
        )}

        {months.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2 text-sm" aria-label="Enquiries per month">
            {months.map((m) => (
              <span key={m.month} className="rounded-md border border-border/50 bg-card px-3 py-1.5">
                <span className="text-muted-foreground">{m.label}</span> <strong>{m.count}</strong>
              </span>
            ))}
          </div>
        )}

        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : error ? (
          <p className="text-destructive" role="alert">The list could not be loaded. Refresh the page; if it still fails, sign out and in again.</p>
        ) : quotes && quotes.length > 0 ? (
          <div className="space-y-4">
            {quotes.map((q) => {
              const state = emailState(q, now);
              const source = describeSource(q.details);
              return (
                <div key={q.id} className={`rounded-lg border bg-card p-5 ${state === "failed" ? "border-destructive/60" : state === "unknown" ? "border-amber-500/60" : "border-border/50"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-semibold">{q.name || "Name not given"}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[q.status] || statusColors.new}`}>
                          {q.status}
                        </span>
                        {state === "failed" && (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-destructive text-destructive-foreground">Email NOT sent</span>
                        )}
                        {state === "unknown" && (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-500/15 text-amber-500">Email not confirmed, check your inbox</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Sent {format(new Date(q.created_at), "dd MMM yyyy, HH:mm")}
                        {state === "sent" && " · emailed to you"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {["new", "contacted", "quoted", "confirmed", "archived"].map((s) => (
                        <Button
                          key={s}
                          variant={q.status === s ? "default" : "outline"}
                          size="sm"
                          className="text-xs capitalize"
                          onClick={() => updateStatus.mutate({ id: q.id, status: s })}
                        >
                          {s}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 text-sm mb-4">
                    {q.email && (mailtoAddress(q.email) ? (
                      <a href={`mailto:${q.email}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground break-all">
                        <Mail className="h-4 w-4 shrink-0" /> {q.email}
                      </a>
                    ) : (
                      <div className="flex items-center gap-2 text-muted-foreground break-all"><Mail className="h-4 w-4 shrink-0" /> {q.email}</div>
                    ))}
                    {q.phone && (
                      <a href={`tel:${q.phone.replace(/\s+/g, "")}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                        <Phone className="h-4 w-4 shrink-0" /> {q.phone}
                      </a>
                    )}
                    {q.event_date && <div className="flex items-center gap-2 text-muted-foreground"><Calendar className="h-4 w-4 shrink-0" /> {q.event_date}</div>}
                    {q.venue && <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" /> {q.venue}</div>}
                    {q.audience_size && <div className="flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4 shrink-0" /> {q.audience_size} attendees</div>}
                    {q.budget_range && <div className="flex items-center gap-2 text-muted-foreground"><DollarSign className="h-4 w-4 shrink-0" /> {q.budget_range}</div>}
                    {q.event_type && <div className="flex items-center gap-2 text-muted-foreground"><Clock className="h-4 w-4 shrink-0" /> {q.event_type}</div>}
                    {q.company && <div className="flex items-center gap-2 text-muted-foreground">Company: {q.company}</div>}
                  </div>

                  {q.services && q.services.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {q.services.map((s: string) => (
                        <span key={s} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{s}</span>
                      ))}
                    </div>
                  )}

                  {q.message && (
                    <div className="bg-secondary/30 rounded p-3 text-sm text-muted-foreground whitespace-pre-wrap break-words">
                      {q.message}
                    </div>
                  )}

                  {source.length > 0 && (
                    <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-[auto_1fr]">
                      {source.map(([label, value]) => (
                        <div key={label} className="contents">
                          <dt className="font-medium">{label}</dt>
                          <dd className="break-all">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            No enquiries saved yet. Enquiries sent before 9 December 2026 were emailed only and are not in this list.
          </div>
        )}
      </div>
    </div>
  );
}
