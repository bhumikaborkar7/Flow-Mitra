import unittest

from app.schemas.schedule import PlotTurnInput
from app.services.scheduling_engine import generate_turns


class SchedulingEngineTests(unittest.TestCase):
    def test_higher_priority_is_scheduled_first(self):
        plots = [
            PlotTurnInput(farmer_id=1, plot_id=1, allocated_litres=1500, priority_score=0.2),
            PlotTurnInput(farmer_id=2, plot_id=2, allocated_litres=1500, priority_score=0.9),
        ]
        turns, unscheduled = generate_turns(plots, "06:00", "18:00", 1500)
        self.assertEqual(turns[0]["farmer_id"], 2)
        self.assertEqual(len(unscheduled), 0)

    def test_turns_do_not_overlap_and_duration_matches_rate(self):
        plots = [
            PlotTurnInput(farmer_id=1, plot_id=1, allocated_litres=1500, priority_score=0.9),
            PlotTurnInput(farmer_id=2, plot_id=2, allocated_litres=3000, priority_score=0.5),
        ]
        turns, _ = generate_turns(plots, "06:00", "18:00", 1500)
        self.assertEqual(turns[0]["end_time"], turns[1]["start_time"])
        self.assertEqual(turns[0]["duration_minutes"], 60.0)
        self.assertEqual(turns[1]["duration_minutes"], 120.0)

    def test_plots_that_do_not_fit_are_returned(self):
        plots = [PlotTurnInput(farmer_id=1, plot_id=1, allocated_litres=3000, priority_score=0.9)]
        turns, unscheduled = generate_turns(plots, "06:00", "07:00", 1500)
        self.assertEqual(len(turns), 0)
        self.assertEqual(len(unscheduled), 1)

    def test_invalid_window_is_rejected(self):
        with self.assertRaises(ValueError):
            generate_turns([], "18:00", "06:00", 1500)


if __name__ == "__main__":
    unittest.main()
