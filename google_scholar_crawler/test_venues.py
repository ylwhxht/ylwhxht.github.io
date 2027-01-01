"""Offline samples of Scholar publication lines."""

import unittest

from venues import classify_venue


class VenueTests(unittest.TestCase):
    def test_profile(self):
        for source, venue in [
            ("AAAI - Oral, 2025", "AAAI"),
            ("AAAI, 2024", "AAAI"),
            ("CVPR, 2026", "CVPR"),
            ("ECCV, 2024", "ECCV"),
            ("TPAMI, 2025", "TPAMI"),
            ("Information Fusion, 2026", "Information Fusion"),
        ]:
            with self.subTest(source=source):
                self.assertEqual(classify_venue(source, source[-4:]), (venue, "published"))

    def test_long_names_and_citations(self):
        for source, venue in [
            ("IEEE Transactions on Pattern Analysis and Machine Intelligence 49 (3), 100-112, 2027", "TPAMI"),
            ("IEEE TPAMI", "TPAMI"),
            ("IEEE Robotics & Automation Letters 12 (1), 405–417, 2027", "RA-L"),
            ("Information Fusion 127, 104240, 2027", "Information Fusion"),
            ("Advances in Neural Information Processing Systems 40, 1000-1021, 2027", "NeurIPS"),
            ("Proceedings of the 44th International Conference on Machine Learning, 2027", "ICML"),
            ("The Fifteenth International Conference on Learning Representations, 2027", "ICLR"),
            ("Proceedings of the AAAI Conference on Artificial Intelligence 41 (4), 1-8, 2027", "AAAI"),
            ("Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition, 2027", "CVPR"),
            ("Proceedings of the IEEE/CVF Computer Vision and Pattern Recognition Conference, 2027", "CVPR"),
            ("2027 IEEE International Conference on Robotics and Automation (ICRA), 123-128", "ICRA"),
            ("IEEE/RSJ International Conference on Intelligent Robots and Systems, 2027", "IROS"),
            ("Proceedings of the Conference on Robot Learning, 2027", "CoRL"),
            ("Proceedings of the 35th ACM International Conference on Multimedia, 2027", "ACM MM"),
            ("ICCV 2027 (Spotlight)", "ICCV"),
        ]:
            with self.subTest(source=source):
                self.assertEqual(classify_venue(source, 2027), (venue, "published"))

    def test_workshops(self):
        for source, venue in [
            ("CVPRW, 2027", "CVPR Workshops"),
            ("ICCV Workshop on 3D Perception, 2027", "ICCV Workshops"),
            ("Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops, 1-10, 2027", "CVPR Workshops"),
            ("NeurIPS 2027 Workshops", "NeurIPS Workshops"),
            ("CVPR 2027, Workshop on Navigation", "CVPR Workshops"),
        ]:
            with self.subTest(source=source):
                self.assertEqual(classify_venue(source, 2027), (venue, "published"))

    def test_track_or_status_after_year(self):
        for text in ("CVPR 2027, under review", "TPAMI, 2027, rejected",
                     "ACL 2027, Findings", "AAAI 2027 (demo)", "ICCV 2027, short paper"):
            with self.subTest(text=text):
                self.assertEqual(classify_venue(text, 2027), (text, "unknown"))
        self.assertEqual(classify_venue("TPAMI, 2027, accepted", 2027), ("TPAMI", "accepted"))

    def test_unconfirmed_and_preprints(self):
        for source in ["arXiv preprint arXiv:2609.29934, 2026", "CoRR abs/2609.29934, 2026", "arXiv"]:
            self.assertEqual(classify_venue(source, 2026), ("arXiv", "preprint"))
        for source in ("CVPR (under review)", "Submitted to TPAMI", "OpenReview",
                       "Unknown source", "CVPR (demo)", "ECCV (submission)"):
            self.assertEqual(classify_venue(source, 2026), (source, "unknown"))
        for source in (None, "", "2026"):
            self.assertEqual(classify_venue(source, 2026), ("", "unknown"))
        self.assertEqual(classify_venue("Other Journal 13 (5), 11-26, 2026", 2026),
                         ("Other Journal", "published"))
        self.assertEqual(classify_venue("ICRA (accepted), 2027", 2027), ("ICRA", "accepted"))
        self.assertEqual(classify_venue("Journal of New Ideas, 2027", 2027),
                         ("Journal of New Ideas", "published"))
        self.assertEqual(classify_venue("Proceedings of the Symposium on New Ideas, 2027", 2027),
                         ("Proceedings of the Symposium on New Ideas", "published"))
