"""Small offline fixtures for the append-only collection builder."""
import unittest

import pack_collection as pack


def card(source, prompt='sample'):
    return dict(source=source,fields={'Text':prompt},cloze=1)


class CollectionTests(unittest.TestCase):
    def test_append_despite_reorder(self):
        old = [dict(card('a'), id=0), dict(card('b'), id=1)]
        imported = pack.align(old, [card('new'),card('b'),card('a','updated')])
        self.assertEqual([(r['id'],r['source']) for r in imported], [(0,'a'),(1,'b'),(2,'new')])

    def test_legacy_image_name(self):
        old = dict(id=0,cloze=1,fields={'Text':'<img src="a.jpg.webp">'})
        new = card('a','<img src="a.jpg">')
        self.assertEqual(pack.align([old],[new])[0]['source'],'a')

    def test_reject_ambiguous_legacy_or_missing_source(self):
        old = dict(id=0,cloze=1,fields={'Text':'sample'})
        with self.assertRaises(ValueError):
            pack.align([old],[card('a'),card('b')])
        with self.assertRaises(ValueError):
            pack.align([dict(old,source='a')],[card('b')])
        with self.assertRaises(ValueError):
            pack.align([], [card('b'),card('b')])

    def test_schedule(self):
        self.assertEqual(pack.prior_review(20400,2,100,6,3,0)['due'],20500)
        self.assertEqual(pack.prior_review(20400,1,1776966804,0,1,0)['at'],1776966804000)
        self.assertIsNone(pack.prior_review(20400,0,70,0,0,0))

    def test_non_cloze_notes(self):
        fields,masks=pack.unpack_fields({0:'Front',1:'Back'},'Prompt\x1fAnswer')
        self.assertEqual(fields['Text'],'Prompt<br>{{c1::Answer}}')
        self.assertFalse(masks)
        _,masks=pack.unpack_fields({0:'Image',1:'I0'},'<img src="x.jpg">\x1f[[rect0::3,5,7,11]]')
        self.assertEqual(masks,[[3,5,7,11]])


if __name__=='__main__':
    unittest.main()
