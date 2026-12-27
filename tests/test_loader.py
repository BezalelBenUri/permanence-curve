import pytest

from permanence_curve.loader import DataFileError, load_hourly


def write(tmp_path, text):
    path = tmp_path / "gauge.csv"
    path.write_text(text)
    return path


def test_reads_millimetres_as_metres_in_utc(tmp_path):
    level = load_hourly(write(tmp_path, "1963,2,2,3,2310\n1963,2,2,4,2260\n"))
    assert level.tolist() == [2.310, 2.260]
    assert str(level.index[0]) == "1963-02-02 03:00:00+00:00"


def test_missing_code_and_skipped_hours_become_gaps(tmp_path):
    # Hour 1 has the "missing" code. Hour 2 is not in the file at all.
    level = load_hourly(
        write(tmp_path, "2000,1,1,0,2000\n2000,1,1,1,-32767\n2000,1,1,3,2100\n")
    )
    assert level.isna().tolist() == [False, True, True, False]


@pytest.mark.parametrize(
    ("text", "message"),
    [
        ("", "no rows"),
        ("date,level\n2000-01-01,2\n", "not a UHSLC"),
        ("2000,13,1,0,2000\n", "impossible date"),
        ("2000,1,1,0,99999\n", "line 1: impossible level"),
        ("2000,1,1,0,2000\n2000,1,1,0,2100\n", "same hour"),
    ],
)
def test_bad_files_are_refused(tmp_path, text, message):
    with pytest.raises(DataFileError, match=message):
        load_hourly(write(tmp_path, text))


def test_file_that_does_not_exist(tmp_path):
    with pytest.raises(DataFileError, match="not found"):
        load_hourly(tmp_path / "nothing.csv")
