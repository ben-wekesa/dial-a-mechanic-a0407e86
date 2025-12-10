import { useState } from "react";
import {
  Clock,
  CheckCircle,
  DollarSign,
  TrendingUp,
  Calendar,
  Car,
  MapPin,
  Filter,
  ChevronDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useServiceRequests } from "@/hooks/useServiceRequests";
import { MechanicLayout } from "@/components/layout/MechanicLayout";
import { format, subDays, subMonths, isAfter } from "date-fns";

const serviceTypeLabels: Record<string, string> = {
  emergency_rescue: "Emergency Rescue",
  repair_at_home: "Repair at Home",
  normal_service: "Normal Service",
};

type TimeFilter = "all" | "week" | "month" | "3months";

export default function MechanicHistory() {
  const { requests, isLoading } = useServiceRequests();
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");

  const completedRequests = requests?.filter((r) => r.status === "completed") || [];

  // Filter by time period
  const filteredRequests = completedRequests.filter((request) => {
    if (timeFilter === "all") return true;
    if (!request.completed_at) return false;

    const completedDate = new Date(request.completed_at);
    const now = new Date();

    switch (timeFilter) {
      case "week":
        return isAfter(completedDate, subDays(now, 7));
      case "month":
        return isAfter(completedDate, subMonths(now, 1));
      case "3months":
        return isAfter(completedDate, subMonths(now, 3));
      default:
        return true;
    }
  });

  // Calculate earnings statistics
  const totalEarnings = filteredRequests.reduce(
    (sum, r) => sum + (r.final_cost || r.estimated_cost || 0),
    0
  );
  const averageEarning = filteredRequests.length > 0 
    ? totalEarnings / filteredRequests.length 
    : 0;
  const highestEarning = filteredRequests.reduce(
    (max, r) => Math.max(max, r.final_cost || r.estimated_cost || 0),
    0
  );

  // Group jobs by month for display
  const jobsByMonth = filteredRequests.reduce((acc, request) => {
    if (!request.completed_at) return acc;
    const monthKey = format(new Date(request.completed_at), "MMMM yyyy");
    if (!acc[monthKey]) acc[monthKey] = [];
    acc[monthKey].push(request);
    return acc;
  }, {} as Record<string, typeof filteredRequests>);

  return (
    <MechanicLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Job History</h1>
            <p className="text-muted-foreground">View your completed jobs and earnings</p>
          </div>
          <Select value={timeFilter} onValueChange={(v) => setTimeFilter(v as TimeFilter)}>
            <SelectTrigger className="w-[180px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter by time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="week">Last 7 Days</SelectItem>
              <SelectItem value="month">Last Month</SelectItem>
              <SelectItem value="3months">Last 3 Months</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Earnings Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card variant="elevated">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">KES {totalEarnings.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Total Earnings</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{filteredRequests.length}</p>
                  <p className="text-xs text-muted-foreground">Jobs Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">KES {Math.round(averageEarning).toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Avg per Job</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold">KES {highestEarning.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Highest Earning</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Job History List */}
        {isLoading ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              Loading job history...
            </CardContent>
          </Card>
        ) : filteredRequests.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                <Clock className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">No Completed Jobs</h3>
              <p className="text-muted-foreground">
                {timeFilter === "all"
                  ? "You haven't completed any jobs yet."
                  : "No completed jobs in this time period."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.entries(jobsByMonth).map(([month, jobs]) => (
              <div key={month} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  <h2 className="font-semibold">{month}</h2>
                  <Badge variant="secondary" className="ml-auto">
                    {jobs.length} job{jobs.length !== 1 ? "s" : ""} • KES{" "}
                    {jobs.reduce((sum, j) => sum + (j.final_cost || j.estimated_cost || 0), 0).toLocaleString()}
                  </Badge>
                </div>

                <div className="grid gap-3">
                  {jobs.map((request) => (
                    <Card key={request.id} variant="glass" className="hover:bg-secondary/50 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="completed">Completed</Badge>
                              <Badge variant="secondary">
                                {serviceTypeLabels[request.service_type]}
                              </Badge>
                              {request.completed_at && (
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(request.completed_at), "MMM d, yyyy 'at' h:mm a")}
                                </span>
                              )}
                            </div>
                            <h3 className="font-medium">{request.client_name}</h3>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Car className="w-3 h-3" />
                              {request.car_year} {request.car_make} {request.car_model} • {request.license_plate}
                            </p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {request.location_address}
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <div className="text-right">
                              <p className="text-lg font-bold text-success">
                                KES {(request.final_cost || request.estimated_cost || 0).toLocaleString()}
                              </p>
                              {request.final_cost && request.estimated_cost && request.final_cost !== request.estimated_cost && (
                                <p className="text-xs text-muted-foreground line-through">
                                  Est: KES {request.estimated_cost.toLocaleString()}
                                </p>
                              )}
                            </div>
                            {request.started_at && request.completed_at && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {Math.round(
                                  (new Date(request.completed_at).getTime() -
                                    new Date(request.started_at).getTime()) /
                                    (1000 * 60)
                                )}{" "}
                                min
                              </p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MechanicLayout>
  );
}
